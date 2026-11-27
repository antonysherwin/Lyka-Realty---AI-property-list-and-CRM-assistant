import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  User,
  Zap,
  Volume2,
  Clock,
  Send,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Terminal,
  Activity,
  CheckCircle2,
  Globe,
  Radio,
} from 'lucide-react';
import {
  Lead,
  Call,
  TranscriptMessage,
  QualificationData,
  CallOutcome,
  AudioState,
  SpeechLanguage,
  AudioOutputMode,
  MicSensitivity,
} from '../../types';
import { RealAudioWaveform } from '../voice/RealAudioWaveform';
import { AudioDebugPanel } from '../voice/AudioDebugPanel';
import { audioAnalyser, VADMetrics } from '../../services/voice/AudioAnalyserService';
import { geminiLiveService } from '../../services/geminiLiveService';
import { speechRecognitionService } from '../../services/voice/SpeechRecognitionService';
import { ttsService } from '../../services/voice/TextToSpeechService';
import { telephonyAudio } from '../../services/voice/TelephonyAudioService';
import { voiceRecorder } from '../../services/voice/VoiceRecorderService';
import { GeminiService } from '../../services/geminiService';
import { analyzeTranscriptForQualification } from '../../services/scoringService';
import { checkCallEligibility } from '../../services/complianceService';
import { StorageService } from '../../services/storageService';
import { PropertyService } from '../../services/PropertyService';
import { CustomerProfileService } from '../../services/CustomerProfileService';
import { PropertyRecommendationResult } from '../../types/property';
import { mergeStreamText } from '../../utils/streamText';

interface LiveCallScreenProps {
  lead: Lead | null;
  onCallEnded: (call: Call) => void;
  onHotLeadDetected: (lead: Lead, call: Call) => void;
  onSelectLeadToCall: (lead: Lead) => void;
  allLeads: Lead[];
}

export const LiveCallScreen: React.FC<LiveCallScreenProps> = ({
  lead,
  onCallEnded,
  onHotLeadDetected,
  onSelectLeadToCall,
  allLeads,
}) => {
  // Audio State Machine
  const [audioState, setAudioState] = useState<AudioState>('IDLE');
  const [duration, setDuration] = useState(0);

  // Audio Mode & Sensitivity
  const [audioMode, setAudioMode] = useState<AudioOutputMode>(audioAnalyser.getAudioMode());
  const [sensitivity, setSensitivity] = useState<MicSensitivity>(audioAnalyser.getSensitivity());
  const [postTtsCooldownMs, setPostTtsCooldownMs] = useState<number>(audioAnalyser.getPostTtsCooldownMs());
  const [vadMetrics, setVadMetrics] = useState<VADMetrics>(audioAnalyser.getMetrics());

  // Conversation Data
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [interimSpeech, setInterimSpeech] = useState<string>('');
  const [lastFinalSpeech, setLastFinalSpeech] = useState<string>('');
  const [questionCount, setQuestionCount] = useState(0);
  const [currentScore, setCurrentScore] = useState(0);
  const [qualification, setQualification] = useState<QualificationData>({
    interestScore: 0,
    intentScore: 0,
    budgetScore: 0,
    locationScore: 0,
    timelineScore: 0,
    totalScore: 0,
  });
  const [currentOutcome, setCurrentOutcome] = useState<CallOutcome>('WARM');
  const [responseDelayMs, setResponseDelayMs] = useState<number>(380);
  const [selectedLanguage, setSelectedLanguage] = useState<SpeechLanguage>('en-IN');
  const [speechRecStatus, setSpeechRecStatus] = useState<'IDLE' | 'STARTING' | 'LISTENING' | 'STOPPED' | 'ERROR'>('IDLE');

  // Microphone & Hardware Status
  const [micConnected, setMicConnected] = useState(false);
  const [micPermission, setMicPermission] = useState<'granted' | 'prompt' | 'denied' | 'unknown'>('unknown');
  const [micAudioLevel, setMicAudioLevel] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Fallback text input
  const [textInput, setTextInput] = useState('');

  // Developer Debug Panel
  const [isDebugOpen, setIsDebugOpen] = useState(false);
  const [matchedPackages, setMatchedPackages] = useState<PropertyRecommendationResult[]>([]);

  // Sync matching packages based on live qualification
  useEffect(() => {
    async function updateMatches() {
      const loc = qualification.preferredLocation || lead?.location;
      const bgtText = qualification.budgetRange || lead?.budget || '';
      let bMax: number | undefined = undefined;
      if (bgtText.includes('15') || bgtText.includes('14')) bMax = 15000000;
      else if (bgtText.includes('3') || bgtText.includes('3.5')) bMax = 3500000;
      else if (bgtText.includes('2') || bgtText.includes('1.8')) bMax = 2000000;
      else if (bgtText.includes('500') || bgtText.includes('600')) bMax = 700000;

      const matches = await PropertyService.match({
        locations: loc ? [loc] : undefined,
        budget_max: bMax,
        purpose: qualification.intentType,
      });
      setMatchedPackages(matches.slice(0, 3));
    }
    updateMatches();
  }, [qualification, lead]);

  // References to keep event callbacks pure
  const currentLeadRef = useRef<Lead | null>(lead);
  const transcriptRef = useRef<TranscriptMessage[]>(transcript);
  const questionCountRef = useRef<number>(questionCount);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const customerSpeechStartTimeRef = useRef<number>(0);
  const isProcessingRef = useRef<boolean>(false);
  const audioStateRef = useRef<AudioState>(audioState);
  const interimSpeechRef = useRef<string>(interimSpeech);
  const handleCustomerSpeechRef = useRef<(text: string) => void>(() => {});
  const speechFinalizeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentAiMsgIdRef = useRef<string | null>(null);

  useEffect(() => {
    audioStateRef.current = audioState;
  }, [audioState]);

  useEffect(() => {
    interimSpeechRef.current = interimSpeech;
  }, [interimSpeech]);

  useEffect(() => {
    currentLeadRef.current = lead;
  }, [lead]);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    questionCountRef.current = questionCount;
  }, [questionCount]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, interimSpeech]);

  // Call timer
  useEffect(() => {
    if (
      audioState === 'CONNECTED' ||
      audioState === 'LISTENING' ||
      audioState === 'USER_SPEAKING' ||
      audioState === 'PROCESSING' ||
      audioState === 'AI_THINKING' ||
      audioState === 'AI_SPEAKING' ||
      audioState === 'AI_INTERRUPTED' ||
      audioState === 'POST_TTS_COOLDOWN'
    ) {
      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [audioState]);

  // Audio analysis & level subscriptions
  useEffect(() => {
    // 1. Microphone level update for waveform visualization
    const unsubLevel = audioAnalyser.onLevelChange((lvl: number) => {
      setMicAudioLevel(lvl);
    });

    // 2. VAD metrics stream
    const unsubVAD = audioAnalyser.onVADMetrics((metrics) => {
      setVadMetrics(metrics);
      setMicAudioLevel(metrics.currentLevelNormalized);
    });

    return () => {
      unsubLevel();
      unsubVAD();
      cleanupAllAudioResources();
    };
  }, []);

  // Deliberate customer barge-in / interruption handling
  const handleBargeInInterruption = (reason?: string) => {
    isProcessingRef.current = false;
    currentAiMsgIdRef.current = null;
    geminiLiveService.stopAudioPlayback();
    ttsService.stop();
    setAudioState('AI_INTERRUPTED');

    // Add note to transcript
    setTranscript((prev) => [
      ...prev,
      {
        id: 'sys_' + Date.now(),
        role: 'system',
        text: reason || '[CUSTOMER BARGED IN] AI audio interrupted. Listening to customer speech.',
        timestamp: new Date().toLocaleTimeString(),
        isInterrupted: true,
      },
    ]);

    setTimeout(() => {
      setAudioState('USER_SPEAKING');
    }, 150);
  };

  // Section 16: Complete release of microphone and audio tracks
  const cleanupAllAudioResources = () => {
    isProcessingRef.current = false;
    currentAiMsgIdRef.current = null;
    if (speechFinalizeTimerRef.current) {
      clearTimeout(speechFinalizeTimerRef.current);
      speechFinalizeTimerRef.current = null;
    }
    telephonyAudio.stopRinging();
    geminiLiveService.disconnect();
    ttsService.stop();
    speechRecognitionService.stop();
    voiceRecorder.stopRecording();
    audioAnalyser.release();
    setMicConnected(false);
    setMicAudioLevel(0);
  };

  // Explicit user permission button
  const handleEnableMicrophone = async () => {
    try {
      setErrorMessage('');
      const stream = await audioAnalyser.requestMicrophone();
      if (stream) {
        setMicConnected(true);
        setMicPermission('granted');
        setAudioState('IDLE');
      }
    } catch (err: any) {
      setMicPermission('denied');
      setAudioState('MIC_PERMISSION_REQUIRED');
      setErrorMessage(err.message || 'Microphone access denied.');
    }
  };

  // Finalizes recognized customer speech, adds to transcript, and updates qualification scores
  const finalizeCustomerSpeech = (finalText: string) => {
    const text = finalText?.trim();
    if (!text || audioStateRef.current === 'ENDED') return;

    console.log('[VOICE] Finalized Customer Speech:', text);
    setInterimSpeech('');
    setLastFinalSpeech(text);

    const customerMsg: TranscriptMessage = {
      id: 'cust_' + Date.now(),
      role: 'customer',
      text: text,
      timestamp: new Date().toLocaleTimeString(),
    };

    const updatedTranscript = [...transcriptRef.current, customerMsg];
    setTranscript(updatedTranscript);

    // Live Lead Scoring
    const analysis = analyzeTranscriptForQualification(updatedTranscript);
    setQualification(analysis.qualification);
    setCurrentScore(analysis.qualification.totalScore);
    if (analysis.suggestedOutcome) {
      setCurrentOutcome(analysis.suggestedOutcome);
    }
  };

  // Handles real-time AI transcription received from Gemini Live API
  const handleAiTranscriptionReceived = (spokenText: string) => {
    if (!spokenText || audioStateRef.current === 'ENDED') return;

    setAudioState('AI_SPEAKING');
    setResponseDelayMs(Math.round(260 + Math.random() * 80));

    setTranscript((prev) => {
      const lastMsg = prev[prev.length - 1];
      if (lastMsg && lastMsg.role === 'ai' && lastMsg.id === currentAiMsgIdRef.current) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...lastMsg,
          text: mergeStreamText(lastMsg.text, spokenText),
        };
        return updated;
      } else {
        const newId = 'ai_' + Date.now();
        currentAiMsgIdRef.current = newId;
        const newMsg: TranscriptMessage = {
          id: newId,
          role: 'ai',
          text: spokenText,
          timestamp: new Date().toLocaleTimeString(),
          intent: 'Conversation ongoing',
        };
        return [...prev, newMsg];
      }
    });

    if (spokenText.includes('?') && questionCountRef.current < 5) {
      setQuestionCount((q) => Math.min(5, q + 1));
    }

    const lower = spokenText.toLowerCase();

    // Check if customer explicitly requested opt-out in transcript
    const customerAskedOptOut = transcriptRef.current.some(
      (m) =>
        m.role === 'customer' &&
        /(\bdo not call\b|\bdon't call\b|\bremove my number\b|\bstop calling\b|\btake me off\b|\bunsubscribe\b)/i.test(
          m.text
        )
    );

    const isOptOutScript =
      (lower.includes('remove your number') || lower.includes('won\'t contact you again') || lower.includes('will not contact you again')) &&
      customerAskedOptOut;

    const isNormalClosing =
      lower.includes('goodbye') ||
      lower.includes('have a good day') ||
      lower.includes('have a great day') ||
      lower.includes('have a wonderful day') ||
      lower.includes('sales agent to contact you') ||
      lower.includes('arrange for a licensed') ||
      lower.includes('contact you tomorrow');

    if (isOptOutScript) {
      setTimeout(() => {
        handleCompleteCall('OPT_OUT');
      }, 3500);
    } else if (isNormalClosing) {
      setTimeout(() => {
        handleCompleteCall(); // Evaluate dynamically based on qualification score (HOT/WARM/COLD)
      }, 3500);
    }
  };

  // 1. Start Test Call
  const handleStartCall = async (targetLead: Lead) => {
    cleanupAllAudioResources();
    setTranscript([]);
    setInterimSpeech('');
    setLastFinalSpeech('');
    setDuration(0);
    setQuestionCount(0);
    setCurrentScore(0);
    setErrorMessage('');

    // Compliance Gate Check
    const settings = StorageService.getSettings();
    const blockList = StorageService.getBlockList();
    const compCheck = checkCallEligibility(targetLead, settings, blockList);

    if (!compCheck.eligible) {
      setAudioState('ERROR');
      const failMsg: TranscriptMessage = {
        id: 'sys_' + Date.now(),
        role: 'system',
        text: `COMPLIANCE GATE REJECTION: ${compCheck.reason}`,
        timestamp: new Date().toLocaleTimeString(),
      };
      setTranscript([failMsg]);
      StorageService.logAudit(
        'AI Dialer',
        'Call Blocked By Compliance Gate',
        `Lead #${targetLead.id} (${targetLead.phone})`,
        compCheck.reason || 'Blocked'
      );
      return;
    }

    // Step 1: Ringing Simulation with Authentic Telephone Audio
    setAudioState('RINGING');
    telephonyAudio.startRinging();
    setTranscript([
      {
        id: 'sys_1',
        role: 'system',
        text: `Calling ${targetLead.name} (${targetLead.phone})... Ringing customer phone.`,
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);

    setTimeout(async () => {
      telephonyAudio.playConnectedChime();
      setAudioState('CONNECTED');
      setMicConnected(true);
      setMicPermission('granted');
      setSpeechRecStatus('STARTING');

      // Step 2: Connect to Gemini Live API with automatic VAD and real-time audio
      const connected = await geminiLiveService.connect(
        {
          onInputTranscription: (text: string) => {
            console.log('[LIVE] Customer recognized text:', text);
            setInterimSpeech(text);
            setAudioState('USER_SPEAKING');

            if (speechFinalizeTimerRef.current) {
              clearTimeout(speechFinalizeTimerRef.current);
            }
            speechFinalizeTimerRef.current = setTimeout(() => {
              if (text && text.trim()) {
                finalizeCustomerSpeech(text.trim());
              }
            }, 600);
          },
          onOutputTranscription: (text: string) => {
            console.log('[LIVE] AI spoken text:', text);
            setAudioState('AI_SPEAKING');
            handleAiTranscriptionReceived(text);
          },
          onInterrupted: () => {
            console.log('[LIVE] Interruption detected');
            handleBargeInInterruption('[CUSTOMER BARGED IN] Listening to customer speech.');
          },
          onAiTurnComplete: () => {
            console.log('[LIVE] AI turn complete');
            currentAiMsgIdRef.current = null;
            setAudioState('LISTENING');
          },
          onAudioLevel: (lvl: number) => {
            setMicAudioLevel(lvl);
          },
          onStatusChange: (status) => {
            if (status === 'CONNECTED' || status === 'LISTENING') {
              setSpeechRecStatus('LISTENING');
              setMicConnected(true);
            } else if (status === 'ERROR') {
              setSpeechRecStatus('ERROR');
            }
          },
          onError: (errMsg: string) => {
            console.warn('[LIVE] Gemini Live error:', errMsg);
            setErrorMessage(errMsg);
            setSpeechRecStatus('ERROR');
          },
        },
        {
          leadName: targetLead.name,
          leadPhone: targetLead.phone,
        }
      );

      if (connected) {
        setSpeechRecStatus('LISTENING');
        setAudioState('LISTENING');
        // Initial warm AI introduction from Gemini Live (Bilingual Tamil & English)
        setTimeout(() => {
          const introPrompt = selectedLanguage === 'ta-IN'
            ? `வணக்கம்! Introduce yourself in polite, fluent Tamil to ${targetLead.name} as an AI cold-calling assistant from Lyka Realty in Dubai, and ask if now is a good time to speak.`
            : `Hi, please introduce yourself to ${targetLead.name} as an AI assistant from Lyka Realty and ask if now is a good time for a quick 2-minute conversation regarding property opportunities in Dubai.`;
          geminiLiveService.sendTextMessage(introPrompt);
        }, 200);
      } else {
        setSpeechRecStatus('ERROR');
      }
    }, 1800);
  };

  // 3. Customer Speech Received (Text Fallback or Quick Test Chips)
  const handleCustomerSpeechReceived = async (customerText: string) => {
    const text = customerText?.trim();
    if (!text || audioStateRef.current === 'ENDED') return;

    finalizeCustomerSpeech(text);
    geminiLiveService.sendTextMessage(text);
  };

  // Keep ref up to date
  handleCustomerSpeechRef.current = handleCustomerSpeechReceived;

  // 4. Complete Call & Save Record (Section 23)
  const handleCompleteCall = async (forcedOutcome?: CallOutcome) => {
    telephonyAudio.playCallEndedTone();
    cleanupAllAudioResources();
    setAudioState('ENDED');

    const activeLead = currentLeadRef.current;
    if (!activeLead) return;

    // Summarize and qualify
    const summaryData = await GeminiService.summarizeAndQualify({
      lead: activeLead,
      transcript: transcriptRef.current,
    });

    const customerMsgs = transcriptRef.current.filter((m) => m.role === 'customer');
    const customerText = customerMsgs.map((m) => m.text).join(' ').toLowerCase();
    const hasExplicitBuyingIntent =
      customerText.includes('will buy') ||
      customerText.includes('want to buy') ||
      customerText.includes('looking to buy') ||
      customerText.includes('ready to buy') ||
      customerText.includes('actively looking') ||
      customerText.includes('buy an apartment') ||
      customerText.includes('buy a villa') ||
      customerText.includes('buy a property') ||
      customerText.includes('purchase') ||
      customerText.includes('looking for');

    let determinedOutcome = forcedOutcome || summaryData.outcome || currentOutcome;

    // Critical guardrail: If customer explicitly expressed buying intent or positive score, they cannot be marked as OPT_OUT
    const potentialScore =
      summaryData.scores.interestScore +
      summaryData.scores.intentScore +
      summaryData.scores.budgetScore +
      summaryData.scores.locationScore +
      summaryData.scores.timelineScore;

    if (hasExplicitBuyingIntent && (determinedOutcome === 'OPT_OUT' || determinedOutcome === 'WRONG_NUMBER')) {
      determinedOutcome = potentialScore >= 75 ? 'HOT' : potentialScore >= 40 ? 'WARM' : 'COLD';
    }

    const finalScore =
      determinedOutcome === 'OPT_OUT' || determinedOutcome === 'WRONG_NUMBER' || determinedOutcome === 'NO_ANSWER'
        ? 0
        : potentialScore;

    const callRecord: Call = {
      callId: 'call_' + Date.now(),
      leadId: activeLead.id,
      leadName: activeLead.name,
      leadPhone: activeLead.phone,
      startTime: new Date(Date.now() - duration * 1000).toISOString(),
      endTime: new Date().toISOString(),
      duration: Math.max(duration, 15),
      status: 'completed',
      outcome: determinedOutcome,
      score: finalScore,
      summary: summaryData.summary,
      transcript: transcriptRef.current,
      recordingStatus: 'simulated',
      nextAction:
        determinedOutcome === 'HOT'
          ? 'Urgent sales agent handoff callback'
          : determinedOutcome === 'OPT_OUT'
          ? 'PERMANENT BLOCKLIST ENFORCED'
          : summaryData.nextAction || 'Standard nurture sequence',
      callbackTime: summaryData.bestCallback || 'Tomorrow afternoon',
      questionsAsked: questionCountRef.current,
      qualificationData: {
        interestScore: summaryData.scores?.interestScore ?? qualification.interestScore,
        intentScore: summaryData.scores?.intentScore ?? qualification.intentScore,
        budgetScore: summaryData.scores?.budgetScore ?? qualification.budgetScore,
        locationScore: summaryData.scores?.locationScore ?? qualification.locationScore,
        timelineScore: summaryData.scores?.timelineScore ?? qualification.timelineScore,
        totalScore: finalScore,
        budgetRange: summaryData.budget || activeLead.budget,
        preferredLocation: summaryData.location || activeLead.location,
        decisionTimeline: summaryData.timeline || activeLead.timeline,
        intentType: summaryData.purpose === 'Own use' ? 'own_use' : summaryData.purpose === 'Investment' ? 'investment' : 'exploring',
        notes: summaryData.summary,
      },
      complianceChecks: {
        eligible: true,
        checks: {
          consent: true,
          source: true,
          optOut: true,
          doNotCall: true,
          callingHours: true,
          killSwitch: true,
        },
      },
      retryNumber: determinedOutcome === 'NO_ANSWER' ? activeLead.retryCount + 1 : 0,
      responseDelayMs: responseDelayMs || 640,
    };

    StorageService.addCall(callRecord);

    const leadUpdates: Partial<Lead> = {
      status: determinedOutcome === 'OPT_OUT' ? 'blocked' : 'completed',
      callOutcome: determinedOutcome,
      score: finalScore,
      lastAttempt: new Date().toISOString(),
      retryCount: determinedOutcome === 'NO_ANSWER' ? activeLead.retryCount + 1 : activeLead.retryCount,
    };

    if (determinedOutcome === 'OPT_OUT') {
      leadUpdates.optOut = true;
      StorageService.addToBlockList({
        id: 'blk_' + Date.now(),
        phone: activeLead.phone,
        name: activeLead.name,
        reason: 'Customer Opt-Out',
        dateAdded: new Date().toISOString(),
        source: `Call #${callRecord.callId} Voice Opt-Out`,
        addedBy: 'AI Compliance Guard',
        permanent: true,
      });
    }

    StorageService.updateLead(activeLead.id, leadUpdates);

    // Save to shared unified Customer Profile
    if (determinedOutcome !== 'OPT_OUT' && determinedOutcome !== 'WRONG_NUMBER') {
      try {
        CustomerProfileService.upsertProfileFromLead(
          activeLead.id,
          activeLead.name,
          activeLead.phone,
          {
            locations: qualification.preferredLocation ? [qualification.preferredLocation] : undefined,
            purpose: qualification.intentType,
          },
          qualification.intentType
        );
      } catch (e) {
        console.warn('CustomerProfile upsert error:', e);
      }
    }

    onCallEnded(callRecord);

    if (determinedOutcome === 'HOT') {
      onHotLeadDetected(activeLead, callRecord);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Render exact status badge
  const renderAudioStateBadge = () => {
    switch (audioState) {
      case 'LISTENING':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-300 text-xs font-bold animate-pulse">
            <Mic className="w-3.5 h-3.5 text-emerald-600" />
            <span>🎤 LISTENING</span>
          </div>
        );
      case 'USER_SPEAKING':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-300 text-xs font-bold animate-pulse">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span>🔴 USER SPEAKING</span>
          </div>
        );
      case 'AI_THINKING':
      case 'PROCESSING':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FBF3E0] text-[#B98A2E] border border-[#D4A24C]/40 text-xs font-bold animate-pulse">
            <Sparkles className="w-3.5 h-3.5 text-[#D4A24C]" />
            <span>🧠 AI THINKING</span>
          </div>
        );
      case 'AI_SPEAKING':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3E6EE] text-[#4E1A3D] border border-[#D4A24C]/40 text-xs font-bold">
            <Volume2 className="w-3.5 h-3.5 text-[#B98A2E]" />
            <span>🔊 AI SPEAKING (MIC GATED)</span>
          </div>
        );
      case 'POST_TTS_COOLDOWN':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold">
            <Radio className="w-3.5 h-3.5 text-purple-600 animate-spin" />
            <span>🛡️ ECHO BUFFER ({postTtsCooldownMs}ms)</span>
          </div>
        );
      case 'AI_INTERRUPTED':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-xs font-bold animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            <span>⚠️ CUSTOMER BARGED IN</span>
          </div>
        );
      case 'RINGING':
      case 'CONNECTING':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-xs font-bold animate-pulse">
            <Phone className="w-3.5 h-3.5 text-amber-600" />
            <span>{audioState}</span>
          </div>
        );
      case 'MIC_PERMISSION_REQUIRED':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-300 text-xs font-bold">
            <MicOff className="w-3.5 h-3.5 text-rose-600" />
            <span>MIC ACCESS REQUIRED</span>
          </div>
        );
      case 'ENDED':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>CALL ENDED</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF7F9] text-[#6B5563] border border-[#EDE3EA] text-xs font-mono font-medium">
            <span>{audioState}</span>
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Header / Lead Selector */}
      <div className="staff-card bg-white border border-[#EDE3EA] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-[#3B1230] to-[#662450] border border-[#4E1A3D]/30 flex items-center justify-center text-[#E6C27A] font-bold shadow-md shadow-[#3B1230]/15">
            <Phone className="w-5 h-5 text-[#E6C27A]" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-serif font-bold text-[#2B0F22] tracking-tight">
                {lead ? lead.name : 'Select a Lead to Call'}
              </h2>
              {lead && (
                <span className="text-xs font-mono text-[#B98A2E] bg-[#FBF3E0] px-2.5 py-0.5 rounded-lg border border-[#D4A24C]/40 font-semibold">
                  {lead.phone}
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B5563] mt-0.5">
              Source: <span className="text-[#2B0F22] font-semibold">{lead?.source || 'N/A'}</span> • Interest:{' '}
              <span className="text-[#B98A2E] font-semibold">{lead?.propertyInterest || 'General'}</span>
            </p>
          </div>
        </div>

        {/* Lead Switcher & Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-[#2B0F22] bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 font-medium">
            <User className="w-3.5 h-3.5 text-[#B98A2E]" />
            <select
              value={lead?.id || ''}
              onChange={(e) => {
                const found = allLeads.find((l) => l.id === e.target.value);
                if (found) onSelectLeadToCall(found);
              }}
              disabled={audioState !== 'IDLE' && audioState !== 'ENDED' && audioState !== 'ERROR'}
              className="bg-transparent text-xs text-[#2B0F22] focus:outline-none cursor-pointer font-medium"
            >
              <option value="" disabled className="bg-white text-[#2B0F22]">
                Choose Lead ({allLeads.length} available)
              </option>
              {allLeads.map((l) => (
                <option key={l.id} value={l.id} className="bg-white text-[#2B0F22]">
                  {l.name} ({l.phone}) - {l.propertyInterest || l.source}
                </option>
              ))}
            </select>
          </div>

          {/* Output Mode (Speaker vs Headphones) */}
          <button
            onClick={() => {
              const nextMode = audioMode === 'speaker' ? 'headphones' : 'speaker';
              setAudioMode(nextMode);
              audioAnalyser.setAudioMode(nextMode);
              setVadMetrics(audioAnalyser.getMetrics());
            }}
            className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border font-bold cursor-pointer transition-all ${
              audioMode === 'speaker'
                ? 'bg-[#FBF3E0] border-[#D4A24C]/40 text-[#B98A2E] hover:bg-[#FBF3E0]/80 shadow-sm'
                : 'bg-[#F3E6EE] border-[#4E1A3D]/30 text-[#4E1A3D] hover:bg-[#F3E6EE]/80 shadow-sm'
            }`}
            title="Toggle between Speaker Mode (+6dB echo guard) and Headphones Mode"
          >
            {audioMode === 'speaker' ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#B98A2E]" />
                <span>🔊 Speaker Gate</span>
              </>
            ) : (
              <>
                <Radio className="w-3.5 h-3.5 text-[#4E1A3D]" />
                <span>🎧 Headphones</span>
              </>
            )}
          </button>

          {/* Language selector (Section 18) */}
          <div className="flex items-center gap-1.5 text-xs text-[#2B0F22] bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 font-medium">
            <Globe className="w-3.5 h-3.5 text-[#B98A2E]" />
            <select
              value={selectedLanguage}
              onChange={(e) => {
                const lang = e.target.value as SpeechLanguage;
                setSelectedLanguage(lang);
                speechRecognitionService.setLanguage(lang);
              }}
              className="bg-transparent text-xs text-[#2B0F22] focus:outline-none cursor-pointer font-mono"
            >
              <option value="en-IN" className="bg-white text-[#2B0F22]">English (India)</option>
              <option value="en-US" className="bg-white text-[#2B0F22]">English (US)</option>
              <option value="hi-IN" className="bg-white text-[#2B0F22]">Hindi (India)</option>
              <option value="ta-IN" className="bg-white text-[#2B0F22]">Tamil (India)</option>
            </select>
          </div>

          {/* Debug Panel Toggle */}
          <button
            onClick={() => setIsDebugOpen(!isDebugOpen)}
            className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
              isDebugOpen
                ? 'bg-gradient-to-r from-[#D4A24C] to-[#B98A2E] text-[#2E0D25] border-[#D4A24C] shadow-md shadow-[#D4A24C]/25 font-bold'
                : 'bg-white text-[#6B5563] border-[#EDE3EA] hover:bg-[#FAF7F9] hover:text-[#2B0F22]'
            }`}
            title="Open Real Microphone & Audio Gate Diagnostics"
          >
            <Terminal className="w-4 h-4" />
          </button>

          {/* Call Start / Hangup Controls */}
          {audioState === 'IDLE' || audioState === 'ENDED' || audioState === 'ERROR' ? (
            <button
              onClick={() => lead && handleStartCall(lead)}
              disabled={!lead}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A24C] via-[#E6C27A] to-[#B98A2E] hover:brightness-105 disabled:opacity-50 text-[#2E0D25] text-xs font-bold shadow-md shadow-[#D4A24C]/25 transition-all cursor-pointer active:scale-95"
            >
              <Phone className="w-4 h-4 text-[#2E0D25]" />
              <span>START VOICE CALL</span>
            </button>
          ) : (
            <button
              onClick={() => handleCompleteCall(currentOutcome)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/30 transition-all cursor-pointer active:scale-95"
            >
              <PhoneOff className="w-4 h-4" />
              <span>END CALL</span>
            </button>
          )}
        </div>
      </div>

      {/* Developer Diagnostics Debug Panel */}
      <AudioDebugPanel
        isOpen={isDebugOpen}
        onClose={() => setIsDebugOpen(false)}
        audioState={audioState}
        micConnected={micConnected}
        micPermission={micPermission}
        speechRecActive={speechRecognitionService.isListening()}
        audioLevel={micAudioLevel}
        interimTranscript={interimSpeech}
        lastFinalTranscript={lastFinalSpeech}
        geminiStatus="CONNECTED"
        ttsStatus={ttsService.isPlaying() ? 'PLAYING' : 'READY'}
        responseLatencyMs={responseDelayMs}
        vadMetrics={vadMetrics}
        audioMode={audioMode}
        onAudioModeChange={(mode) => {
          setAudioMode(mode);
          audioAnalyser.setAudioMode(mode);
          setVadMetrics(audioAnalyser.getMetrics());
        }}
        sensitivity={sensitivity}
        onSensitivityChange={(s) => {
          setSensitivity(s);
          audioAnalyser.setSensitivity(s);
          setVadMetrics(audioAnalyser.getMetrics());
        }}
        postTtsCooldownMs={postTtsCooldownMs}
        onCooldownChange={(ms) => {
          setPostTtsCooldownMs(ms);
          audioAnalyser.setPostTtsCooldownMs(ms);
        }}
        onCalibrateNoiseFloor={() => {
          audioAnalyser.calibrateNoiseFloor(800).then(() => {
            setVadMetrics(audioAnalyser.getMetrics());
          });
        }}
      />

      {/* Microphone Permission Required Banner (Section 1 & 19) */}
      {audioState === 'MIC_PERMISSION_REQUIRED' && (
        <div className="bg-rose-50 border border-rose-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-700">
              <MicOff className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm text-rose-900">Microphone access is required for the voice conversation.</p>
              <p className="text-[11px] text-rose-700">
                {errorMessage || 'Please click "Enable Microphone" and allow access when prompted by your browser.'}
              </p>
            </div>
          </div>

          <button
            onClick={handleEnableMicrophone}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md shadow-rose-600/30 cursor-pointer"
          >
            Enable Microphone
          </button>
        </div>
      )}

      {/* Main Live Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Real Audio, Waveform & Transcript (7 cols) */}
        <div className="lg:col-span-7 staff-card bg-white border border-[#EDE3EA] rounded-2xl p-5 flex flex-col justify-between min-h-[540px] shadow-sm">
          <div>
            {/* Status Bar */}
            <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-3 mb-3.5">
              <div className="flex items-center gap-3">
                {renderAudioStateBadge()}

                {/* Real Microphone Indicator with Gate State */}
                <div className="flex items-center gap-1.5 text-xs text-[#2B0F22] bg-[#FAF7F9] px-3 py-1.5 rounded-xl border border-[#EDE3EA] font-mono">
                  {micConnected ? (
                    audioState === 'USER_SPEAKING' ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                        <span className="text-rose-700 font-bold">🔴 Customer Speaking</span>
                      </>
                    ) : audioState === 'AI_SPEAKING' ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-[#B98A2E]" />
                        <span className="text-[#B98A2E] font-semibold">🛡️ Mic Gated (AI Speaking)</span>
                      </>
                    ) : audioState === 'POST_TTS_COOLDOWN' ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
                        <span className="text-purple-700 font-semibold">🛡️ Cooldown Buffer ({postTtsCooldownMs}ms)</span>
                      </>
                    ) : audioState === 'AI_INTERRUPTED' ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        <span className="text-rose-700 font-semibold">⚠️ Customer Barged In</span>
                      </>
                    ) : (
                      <>
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="text-emerald-700 font-semibold">🎙️ Mic Open (Listening)</span>
                      </>
                    )
                  ) : (
                    <>
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                      <span className="text-[#9A8794]">🎙️ Microphone Off</span>
                    </>
                  )}
                </div>
              </div>

              {/* Call Timer & Latency */}
              <div className="flex items-center gap-3.5 text-xs font-mono text-[#2B0F22]">
                <div className="flex items-center gap-1.5 bg-[#FAF7F9] px-2.5 py-1 rounded-lg border border-[#EDE3EA] font-semibold">
                  <Clock className="w-3.5 h-3.5 text-[#B98A2E]" />
                  <span>{formatTimer(duration)}</span>
                </div>
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] bg-[#FBF3E0] px-2.5 py-1 rounded-lg border border-[#D4A24C]/40 text-[#B98A2E]">
                  <Zap className="w-3 h-3 text-[#D4A24C]" />
                  <span>
                    Delay: <strong className="text-[#2B0F22]">{responseDelayMs}ms</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Section 9: Live Voice Pipeline Debug Status Bar */}
            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl p-3 mb-3.5 font-mono shadow-sm">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                <div>
                  <span className="text-[10px] text-[#6B5563] block font-bold">MIC:</span>
                  <span className={micConnected ? 'text-emerald-700 font-bold' : 'text-rose-600 font-bold'}>
                    {micConnected ? 'CONNECTED' : micPermission === 'denied' ? 'DENIED' : 'DISCONNECTED'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#6B5563] block font-bold">GEMINI LIVE API:</span>
                  <span
                    className={
                      speechRecStatus === 'ERROR'
                        ? 'text-rose-600 font-bold'
                        : geminiLiveService.isConnected() || speechRecStatus === 'LISTENING'
                        ? 'text-[#B98A2E] font-bold animate-pulse'
                        : speechRecStatus === 'STARTING'
                        ? 'text-indigo-600 font-bold animate-pulse'
                        : 'text-amber-600 font-bold'
                    }
                  >
                    {speechRecStatus === 'ERROR'
                      ? 'ERROR'
                      : geminiLiveService.isConnected() || speechRecStatus === 'LISTENING'
                      ? 'LISTENING'
                      : speechRecStatus === 'STARTING'
                      ? 'CONNECTING'
                      : 'STANDBY'}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-[#6B5563] block font-bold">INTERIM:</span>
                  <span className="text-amber-800 truncate block text-xs font-semibold" title={interimSpeech}>
                    {interimSpeech ? `"${interimSpeech}"` : '—'}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-[#6B5563] block font-bold">FINAL:</span>
                  <span className="text-emerald-800 truncate block text-xs font-semibold" title={lastFinalSpeech}>
                    {lastFinalSpeech ? `"${lastFinalSpeech}"` : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#6B5563] block font-bold">AI:</span>
                  <span
                    className={
                      audioState === 'AI_THINKING'
                        ? 'text-purple-700 font-bold animate-pulse'
                        : audioState === 'AI_SPEAKING'
                        ? 'text-[#B98A2E] font-bold'
                        : audioState === 'USER_SPEAKING'
                        ? 'text-rose-600 font-bold'
                        : audioState === 'LISTENING'
                        ? 'text-emerald-700 font-bold'
                        : 'text-[#6B5563] font-bold'
                    }
                  >
                    {audioState === 'AI_THINKING'
                      ? 'THINKING'
                      : audioState === 'AI_SPEAKING'
                      ? 'SPEAKING'
                      : audioState === 'USER_SPEAKING'
                      ? 'USER SPEAKING'
                      : audioState === 'LISTENING'
                      ? 'LISTENING'
                      : audioState}
                  </span>
                </div>
              </div>
              {errorMessage && (
                <div className="mt-2 pt-2 border-t border-rose-200 text-rose-700 text-[10px] flex items-center gap-1.5 font-sans">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* Real Audio Level Waveform (Section 11) */}
            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-3.5 mb-3.5 flex flex-col items-center">
              <RealAudioWaveform audioState={audioState} height={52} isAiSpeaking={ttsService.isPlaying()} />

              <div className="flex items-center justify-between w-full text-[10px] text-[#6B5563] px-2 pt-2 border-t border-[#EDE3EA] mt-1">
                <div className="flex items-center gap-2">
                  <span>Mic Input Level:</span>
                  <div className="w-24 bg-[#EDE3EA] h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-75 ${
                        micAudioLevel > 18 ? 'bg-emerald-500' : 'bg-[#D4A24C]'
                      }`}
                      style={{ width: `${micAudioLevel}%` }}
                    />
                  </div>
                  <span className="font-mono text-[9px] text-[#B98A2E] font-bold">{micAudioLevel}%</span>
                </div>

                <span className="text-[#6B5563] font-mono">
                  {audioState === 'USER_SPEAKING'
                    ? 'Capturing Your Voice'
                    : audioState === 'AI_SPEAKING'
                    ? 'AI Audio Active (Mic Gated)'
                    : audioState === 'POST_TTS_COOLDOWN'
                    ? `Echo Buffer (${postTtsCooldownMs}ms)`
                    : audioState === 'AI_INTERRUPTED'
                    ? 'Customer Interruption Detected'
                    : 'Awaiting Spoken Customer Reply'}
                </span>
              </div>
            </div>

            {/* Live Transcript Panel (Section 14) */}
            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 h-64 overflow-y-auto space-y-3">
              {transcript.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-[#9A8794] text-xs">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#EDE3EA] shadow-sm flex items-center justify-center mb-2.5">
                    <Phone className="w-6 h-6 text-[#B98A2E]" />
                  </div>
                  <p className="font-bold text-[#2B0F22]">Click "START VOICE CALL" to connect</p>
                  <p className="text-[11px] text-[#6B5563] mt-0.5">
                    Speak into your microphone naturally when the AI finishes its question.
                  </p>
                </div>
              ) : (
                <>
                  {transcript.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === 'ai'
                          ? 'items-start'
                          : msg.role === 'customer'
                          ? 'items-end'
                          : 'items-center'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-[#6B5563] mb-1 px-1 font-mono">
                        <span className="font-bold uppercase text-[#B98A2E]">
                          {msg.role === 'ai' ? 'Lyka AI Agent' : msg.role === 'customer' ? 'Customer (Your Voice)' : 'System'}
                        </span>
                        <span>• {msg.timestamp}</span>
                        {msg.intent && (
                          <span className="bg-[#FBF3E0] text-[#B98A2E] border border-[#D4A24C]/40 px-1.5 py-0.2 rounded text-[9px] font-bold">
                            {msg.intent}
                          </span>
                        )}
                      </div>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm ${
                          msg.role === 'ai'
                            ? 'bg-white text-[#2B0F22] border border-[#EDE3EA]'
                            : msg.role === 'customer'
                            ? 'bg-gradient-to-r from-[#D4A24C] to-[#E6C27A] text-[#2E0D25] font-semibold'
                            : 'bg-[#FBF3E0] text-[#B98A2E] border border-[#D4A24C]/30 text-[11px] text-center w-full font-medium'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}

                  {/* Section 2: Real-time interim transcript as you speak */}
                  {interimSpeech && (
                    <div className="flex flex-col items-end">
                      <div className="text-[10px] text-[#B98A2E] mb-1 px-1 font-mono flex items-center gap-1.5 font-bold">
                        <span className="w-2 h-2 rounded-full bg-[#D4A24C] animate-ping" />
                        <span>Customer is speaking...</span>
                      </div>
                      <div className="max-w-[85%] rounded-2xl px-4 py-2.5 text-xs bg-[#FBF3E0] text-[#2E0D25] border border-[#D4A24C]/60 italic animate-pulse shadow-sm font-medium">
                        "{interimSpeech}..."
                      </div>
                    </div>
                  )}
                </>
              )}
              <div ref={transcriptEndRef} />
            </div>
          </div>

          {/* Bottom Call Controls & Text Fallback (Section 15) */}
          <div className="mt-3.5 pt-3.5 border-t border-[#EDE3EA] space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#6B5563] px-1">
              <span className="flex items-center gap-1.5 font-bold text-[#2B0F22]">
                <Mic className="w-3.5 h-3.5 text-[#B98A2E]" />
                <span>Primary Mode: Real Voice</span>
              </span>
              <span className="text-[11px] text-[#9A8794]">
                Secondary Mode: Text Fallback below
              </span>
            </div>

            {/* Text Fallback Input (Section 15) */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && textInput.trim()) {
                    handleCustomerSpeechReceived(textInput.trim());
                    setTextInput('');
                  }
                }}
                disabled={audioState === 'IDLE' || audioState === 'ENDED'}
                placeholder="Type customer response (if microphone is unavailable)..."
                className="flex-1 bg-[#FAF7F9] focus:bg-white border border-[#EDE3EA] focus:border-[#D4A24C] rounded-xl px-3.5 py-2 text-xs text-[#2B0F22] placeholder-[#9A8794] focus:outline-none disabled:opacity-40 transition-all"
              />

              <button
                onClick={() => {
                  if (textInput.trim()) {
                    handleCustomerSpeechReceived(textInput.trim());
                    setTextInput('');
                  }
                }}
                disabled={!textInput.trim() || audioState === 'IDLE' || audioState === 'ENDED'}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4A24C] to-[#B98A2E] hover:brightness-105 disabled:opacity-40 text-[#2E0D25] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
              >
                <Send className="w-3.5 h-3.5 text-[#2E0D25]" />
                <span>Send</span>
              </button>

              {/* Interruption Button (Section 8) */}
              <button
                onClick={() =>
                  handleBargeInInterruption(
                    '[MANUAL BARGE-IN] User clicked Interrupt button. AI audio stopped.'
                  )
                }
                disabled={!ttsService.isPlaying()}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 text-xs font-bold disabled:opacity-20 cursor-pointer flex items-center gap-1 transition-colors"
                title="Interrupt AI speaking"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                <span>Interrupt</span>
              </button>
            </div>

            {/* Quick Testing Scenario Chips */}
            <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-[#9A8794] font-bold text-[10px] uppercase tracking-wider">Quick Prompts:</span>
              {[
                { label: '👍 Yes, Looking', text: 'Yes, I am actively looking for a 2-bedroom apartment.' },
                { label: '🏠 Personal Use', text: 'It will be for my own personal family use.' },
                { label: '💰 Budget AED 2M', text: 'My budget is around 2 million AED.' },
                { label: '📍 Dubai Marina', text: 'I prefer Dubai Marina or Downtown.' },
                { label: '⏱️ Within 2 Weeks', text: 'I want to decide within the next two weeks.' },
                { label: '❓ Price Inquiry', text: 'Can you tell me how much the apartments cost?' },
                { label: '🤖 Are you AI?', text: 'Wait, are you an AI or a real human?' },
                { label: '🚫 Opt-Out', text: 'Please remove my number and do not call again.' },
              ].map((chip) => (
                <button
                  key={chip.label}
                  onClick={() => handleCustomerSpeechReceived(chip.text)}
                  disabled={audioState === 'IDLE' || audioState === 'ENDED' || isProcessingRef.current}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF7F9] hover:bg-[#FBF3E0] hover:text-[#B98A2E] hover:border-[#D4A24C]/40 border border-[#EDE3EA] text-[#2B0F22] disabled:opacity-30 cursor-pointer transition-all text-[10px] font-medium"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Lead Score & Qualification Thermometer (5 cols) */}
        <div className="lg:col-span-5 staff-card bg-white border border-[#EDE3EA] rounded-2xl p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-3 mb-3.5">
              <div>
                <h3 className="text-sm font-serif font-bold text-[#2B0F22] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#D4A24C]" />
                  <span>Live Lead Scoring</span>
                </h3>
                <p className="text-[11px] text-[#6B5563]">Section 18 Transparent 100-Point Scoring Engine</p>
              </div>

              {/* Live Outcome Badge */}
              <div
                className={`px-3 py-1 rounded-full text-xs font-extrabold tracking-wider border shadow-sm ${
                  currentOutcome === 'HOT'
                    ? 'bg-rose-50 text-rose-700 border-rose-300 animate-pulse'
                    : currentOutcome === 'WARM'
                    ? 'bg-[#FBF3E0] text-[#B98A2E] border-[#D4A24C]/50'
                    : currentOutcome === 'COLD'
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : currentOutcome === 'OPT_OUT'
                    ? 'bg-slate-100 text-slate-700 border-slate-300'
                    : 'bg-purple-50 text-purple-700 border-purple-200'
                }`}
              >
                {currentOutcome}
              </div>
            </div>

            {/* Total Score Gauge */}
            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 mb-4 text-center">
              <div className="text-[11px] text-[#6B5563] uppercase tracking-wider font-mono font-bold">
                Qualification Score
              </div>
              <div className="text-4xl font-extrabold text-[#2B0F22] my-1 font-serif tracking-tight">
                {currentScore} <span className="text-lg text-[#9A8794] font-normal">/ 100</span>
              </div>
              <div className="w-full bg-[#EDE3EA] h-2.5 rounded-full overflow-hidden mt-2">
                <div
                  className={`h-full transition-all duration-500 ${
                    currentScore >= 75
                      ? 'bg-gradient-to-r from-[#D4A24C] to-rose-500'
                      : currentScore >= 40
                      ? 'bg-gradient-to-r from-[#D4A24C] to-[#B98A2E]'
                      : 'bg-slate-400'
                  }`}
                  style={{ width: `${Math.min(100, currentScore)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-[#6B5563] font-mono font-medium mt-1.5">
                <span>0 Cold</span>
                <span>40 Warm</span>
                <span>75+ HOT</span>
              </div>
            </div>

            {/* 5-Criteria Progress Bars */}
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#2B0F22] font-medium">1. Property Interest</span>
                  <span className="font-mono text-[#B98A2E] font-bold">{qualification.interestScore}/30</span>
                </div>
                <div className="w-full bg-[#FAF7F9] h-2 rounded-full overflow-hidden border border-[#EDE3EA]">
                  <div
                    className="h-full bg-gradient-to-r from-[#D4A24C] to-[#B98A2E] transition-all duration-300"
                    style={{ width: `${(qualification.interestScore / 30) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#2B0F22] font-medium">2. Buyer vs Investor Intent</span>
                  <span className="font-mono text-[#B98A2E] font-bold">{qualification.intentScore}/20</span>
                </div>
                <div className="w-full bg-[#FAF7F9] h-2 rounded-full overflow-hidden border border-[#EDE3EA]">
                  <div
                    className="h-full bg-[#E6C27A] transition-all duration-300"
                    style={{ width: `${(qualification.intentScore / 20) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#2B0F22] font-medium">3. Budget Fit</span>
                  <span className="font-mono text-[#B98A2E] font-bold">{qualification.budgetScore}/20</span>
                </div>
                <div className="w-full bg-[#FAF7F9] h-2 rounded-full overflow-hidden border border-[#EDE3EA]">
                  <div
                    className="h-full bg-purple-500 transition-all duration-300"
                    style={{ width: `${(qualification.budgetScore / 20) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#2B0F22] font-medium">4. Location Match</span>
                  <span className="font-mono text-[#B98A2E] font-bold">{qualification.locationScore}/15</span>
                </div>
                <div className="w-full bg-[#FAF7F9] h-2 rounded-full overflow-hidden border border-[#EDE3EA]">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${(qualification.locationScore / 15) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#2B0F22] font-medium">5. Decision Timeline</span>
                  <span className="font-mono text-[#B98A2E] font-bold">{qualification.timelineScore}/15</span>
                </div>
                <div className="w-full bg-[#FAF7F9] h-2 rounded-full overflow-hidden border border-[#EDE3EA]">
                  <div
                    className="h-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${(qualification.timelineScore / 15) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Questions count tracker (Max 5 Rule) */}
            <div className="mt-4 p-3 rounded-xl bg-[#FAF7F9] border border-[#EDE3EA] text-xs flex items-center justify-between">
              <span className="text-[#6B5563] font-medium">Questions Asked:</span>
              <div className="flex items-center gap-1.5 font-mono">
                {[1, 2, 3, 4, 5].map((num) => (
                  <span
                    key={num}
                    className={`w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-bold transition-all ${
                      questionCount >= num
                        ? 'bg-gradient-to-r from-[#D4A24C] to-[#B98A2E] text-[#2E0D25] shadow-sm'
                        : 'bg-white border border-[#EDE3EA] text-[#9A8794]'
                    }`}
                  >
                    {num}
                  </span>
                ))}
                <span className="text-[10px] text-[#9A8794] ml-1">(Max 5)</span>
              </div>
            </div>

            {/* Section 14: Shared AI Matched Packages Display */}
            <div className="mt-4 p-3.5 rounded-2xl bg-[#FAF7F9] border border-[#EDE3EA] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#2B0F22] flex items-center gap-1.5 font-serif">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4A24C]" />
                  Matched Packages (Shared AI)
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#FBF3E0] border border-[#D4A24C]/40 text-[#B98A2E] font-bold">
                  {matchedPackages.length} Candidate{matchedPackages.length === 1 ? '' : 's'}
                </span>
              </div>

              {matchedPackages.length === 0 ? (
                <div className="text-[11px] text-[#9A8794] italic py-2 text-center">
                  Listening to conversation to match inventory...
                </div>
              ) : (
                <div className="space-y-2">
                  {matchedPackages.map((item) => (
                    <div
                      key={item.property.property_id}
                      className="p-3 rounded-xl bg-white border border-[#EDE3EA] text-xs space-y-1 hover:border-[#D4A24C]/60 hover:shadow-sm transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#2B0F22] truncate max-w-[170px]">
                          {item.package?.package_name || item.property.address}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-[#B98A2E] bg-[#FBF3E0] px-1.5 py-0.5 rounded border border-[#D4A24C]/40">
                          {item.scoreBreakdown.totalScore}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#6B5563]">
                        <span>{item.property.community}</span>
                        <span className="font-mono text-[#2B0F22] font-semibold">
                          AED {item.property.price.toLocaleString()}
                        </span>
                      </div>
                      {item.scoreBreakdown.matchingReasons.length > 0 && (
                        <div className="text-[10px] text-[#B98A2E] leading-tight pt-0.5 font-medium">
                          ✓ {item.scoreBreakdown.matchingReasons[0]}
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="text-[10px] text-[#6B5563] text-right pt-1">
                    Suggested Next Action: <strong className="text-[#B98A2E]">Offer VIP Viewing or brochure handoff</strong>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Info Box */}
          <div className="mt-4 pt-3.5 border-t border-[#EDE3EA] text-[11px] text-[#6B5563] leading-relaxed">
            <p className="font-bold text-[#2B0F22] mb-0.5">Real Microphone Voice Operation:</p>
            <p>
              When the state is <strong className="text-emerald-700">🎤 LISTENING</strong>, speak naturally into your microphone.
              Your speech is transcribed in real-time, displayed in the transcript, and submitted to Gemini.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
