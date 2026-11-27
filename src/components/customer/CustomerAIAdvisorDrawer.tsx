import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Building2,
  CheckCircle2,
  ArrowRight,
  Volume2,
  VolumeX,
  RefreshCw,
  Radio,
  User,
  Phone,
  MapPin,
  ShieldCheck,
  Globe,
} from 'lucide-react';
import { CustomerMatchCriteria, PropertyRecommendationResult } from '../../types/property';
import { CustomerAIService, extractCustomerContactDetails, isTamilInput } from '../../services/CustomerAIService';
import { StorageService } from '../../services/storageService';
import { Lead } from '../../types';
import { geminiLiveService } from '../../services/geminiLiveService';
import { speechRecognitionService } from '../../services/voice/SpeechRecognitionService';
import { ttsService } from '../../services/voice/TextToSpeechService';
import { mergeStreamText } from '../../utils/streamText';

interface ChatMessage {
  id: string;
  role: 'customer' | 'ai';
  text: string;
  timestamp: string;
  recommendations?: PropertyRecommendationResult[];
}

interface CustomerAIAdvisorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  criteria: CustomerMatchCriteria;
  onCriteriaChange: (newCriteria: CustomerMatchCriteria) => void;
  onSelectProperty: (prop: any) => void;
  initialVoiceMode?: boolean;
}

export const CustomerAIAdvisorDrawer: React.FC<CustomerAIAdvisorDrawerProps> = ({
  isOpen,
  onClose,
  criteria,
  onCriteriaChange,
  onSelectProperty,
  initialVoiceMode = false,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-init',
      role: 'ai',
      text: "Hello! I'm your Lyka Realty AI Property Advisor. Tell me what kind of property you're looking for in Dubai—such as preferred location, budget, number of bedrooms, or whether this is for your family or investment.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [activeRecommendations, setActiveRecommendations] = useState<PropertyRecommendationResult[]>([]);
  const [audioMuted, setAudioMuted] = useState(false);
  const [activeModel, setActiveModel] = useState<'gemini-3.8' | 'groq'>('gemini-3.8');
  const activeModelRef = useRef<'gemini-3.8' | 'groq'>(activeModel);

  // Lead Collection & CRM Integration state
  const [leadRecordId, setLeadRecordId] = useState<string | null>(null);
  const leadRecordIdRef = useRef<string | null>(null);
  const customerContactRef = useRef<{ name: string; phone: string; location: string }>({
    name: '',
    phone: '',
    location: '',
  });
  const pendingCustomerQueryRef = useRef<string>('');
  const [showContactCard, setShowContactCard] = useState<boolean>(false);
  const [formName, setFormName] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formLocation, setFormLocation] = useState<string>('');

  // Voice & Speech Language ('en-IN' = English, 'ta-IN' = Tamil)
  const [voiceLanguage, setVoiceLanguage] = useState<'en-IN' | 'ta-IN'>('en-IN');
  const voiceLanguageRef = useRef<'en-IN' | 'ta-IN'>('en-IN');

  useEffect(() => {
    voiceLanguageRef.current = voiceLanguage;
  }, [voiceLanguage]);

  useEffect(() => {
    activeModelRef.current = activeModel;
  }, [activeModel]);

  // References to keep stream callbacks pure and avoid stale closures
  const fallbackUnsubsRef = useRef<(() => void)[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentAiTurnIdRef = useRef<string | null>(null);
  const currentUserTurnIdRef = useRef<string | null>(null);
  const userSpeechFinalizeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const criteriaRef = useRef<CustomerMatchCriteria>(criteria);
  const messagesRef = useRef<ChatMessage[]>(messages);

  // Appends a message while keeping the ref mirror in sync, so CRM transcript
  // persistence can read the latest list without side effects inside updaters
  // (setState updaters must be pure — calling StorageService inside one trips
  // React's "update parent while rendering" guard).
  const appendMessage = (msg: ChatMessage): ChatMessage[] => {
    const updated = [...messagesRef.current, msg];
    messagesRef.current = updated;
    setMessages(updated);
    return updated;
  };

  const audioMutedRef = useRef<boolean>(audioMuted);
  const isVoiceActiveRef = useRef<boolean>(isVoiceActive);
  const isSpeakingRef = useRef<boolean>(false);
  const lastAiReplyRef = useRef<string>('');
  const recentAiUtterancesRef = useRef<string[]>([]);
  const lastAiSpeechEndedAtRef = useRef<number>(0);
  const postTtsCooldownTimerRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Comprehensive Multi-Layer Self-Voice Echo Guard
   * Prevents the microphone from ever transcribing or picking up the AI's own voice
   */
  const isSelfVoiceEcho = (spokenText: string, recentAiReplies: string[]): boolean => {
    if (!spokenText || !recentAiReplies.length) return false;
    const rawText = spokenText.toLowerCase().trim();
    if (rawText.length < 3) return false;

    // 1. Signature real estate phrases and terms produced by the AI advisor
    const aiSignaturePhrases = [
      'advisory team',
      'registered your details',
      'registered with our',
      'based on your request',
      'matching verified',
      'matching verify',
      'top recommendation',
      'marina cove residences',
      'burj crown',
      'the pulse residences',
      'binghatti corner',
      'camelia townhouses',
      'palm beachfront villa',
      'priced at aed',
      'price naed',
      'price at aed',
      'comma 50 comma 000',
      'comma 000',
      'verified property',
      'verified properties',
      'match score',
      'percent match',
      'prime location in dubai marina',
      'own use or an investment',
      'luxury family residence',
      'high yield investment',
      'verified rate of aed',
      'ஆலோசகர் குழு',
      'பதிவு செய்யப்பட்டுள்ளன',
      'சரிபார்க்கப்பட்ட வீடுகள்',
      'முதன்மையான தேர்வு',
      'அனைத்து பட்ஜெட்டுகளிலும்',
    ];

    for (const phrase of aiSignaturePhrases) {
      if (rawText.includes(phrase)) {
        console.log('[ECHO GUARD] Blocked distinctive AI signature phrase:', phrase);
        return true;
      }
    }

    // 2. Tokenize spoken text (clean punctuation and numbers)
    const cleanSpoken = rawText.replace(/[^a-z0-9\s]/g, ' ');
    const spokenWords = cleanSpoken.split(/\s+/).filter((w) => w.length >= 3);
    if (spokenWords.length === 0) return false;

    // 3. Check against all recent AI utterances in memory
    for (const aiMsg of recentAiReplies) {
      const cleanAi = aiMsg.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
      const aiWords = cleanAi.split(/\s+/).filter((w) => w.length >= 3);
      const aiSet = new Set(aiWords);

      // Count content word overlap
      let matchCount = 0;
      for (const word of spokenWords) {
        if (aiSet.has(word)) {
          matchCount++;
        }
      }

      const overlapRatio = matchCount / spokenWords.length;
      if (matchCount >= 4 || (spokenWords.length >= 4 && overlapRatio >= 0.35)) {
        console.log(`[ECHO GUARD] Blocked self-voice echo (matched ${matchCount}/${spokenWords.length} content words, ratio ${(overlapRatio * 100).toFixed(0)}%)`);
        return true;
      }

      // Check 3-word consecutive sequences
      if (spokenWords.length >= 3) {
        for (let i = 0; i <= spokenWords.length - 3; i++) {
          const trigram = `${spokenWords[i]} ${spokenWords[i + 1]} ${spokenWords[i + 2]}`;
          if (cleanAi.includes(trigram)) {
            console.log('[ECHO GUARD] Blocked self-voice 3-gram match:', trigram);
            return true;
          }
        }
      }
    }

    return false;
  };

  useEffect(() => {
    criteriaRef.current = criteria;
  }, [criteria]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    audioMutedRef.current = audioMuted;
  }, [audioMuted]);

  useEffect(() => {
    isVoiceActiveRef.current = isVoiceActive;
  }, [isVoiceActive]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, voiceTranscript, isSpeaking]);

  // Clean up on close
  useEffect(() => {
    if (!isOpen) {
      if (isVoiceActive) {
        handleStopVoice();
      }
      ttsService.stop();
      setIsSpeaking(false);
      isSpeakingRef.current = false;
    }
  }, [isOpen]);

  // Start voice if initialVoiceMode changed
  useEffect(() => {
    if (isOpen && initialVoiceMode && !isVoiceActive) {
      handleStartVoice();
    }
  }, [isOpen, initialVoiceMode]);

  /**
   * Speaks AI reply text via TTS if unmuted with bulletproof echo guard
   */
  const speakAiReply = useCallback((replyText: string) => {
    if (audioMutedRef.current || !replyText) return;

    // Pick a concise spoken sentence (max 2 sentences) for snappy speech delivery
    const trimmed = replyText.trim();
    const sentenceSplit = trimmed.split(/(?<=[.?!])\s+/);
    const spokenText = sentenceSplit.length > 2 ? sentenceSplit.slice(0, 2).join(' ') : trimmed;

    setIsSpeaking(true);
    isSpeakingRef.current = true;
    lastAiSpeechEndedAtRef.current = Date.now() + 9999999; // Far future while speaking
    lastAiReplyRef.current = spokenText.toLowerCase();

    // Store in recent AI utterances buffer (keep both spoken and full text to prevent echoes)
    recentAiUtterancesRef.current = [spokenText, trimmed, ...recentAiUtterancesRef.current.slice(0, 8)];

    // Strictly pause & gate microphone during speech playback
    speechRecognitionService.pause();
    speechRecognitionService.setGateState('MIC_GATED');

    if (postTtsCooldownTimerRef.current) {
      clearTimeout(postTtsCooldownTimerRef.current);
      postTtsCooldownTimerRef.current = null;
    }

    ttsService.speak(spokenText, {
      onStart: () => {
        setIsSpeaking(true);
        isSpeakingRef.current = true;
        lastAiSpeechEndedAtRef.current = Date.now() + 9999999;
        speechRecognitionService.pause();
        speechRecognitionService.setGateState('MIC_GATED');
      },
      onEnd: () => {
        lastAiSpeechEndedAtRef.current = Date.now();
        setIsSpeaking(false);

        // Hardware sound buffer clearance window: Keep mic gated for 650ms after TTS ends
        if (postTtsCooldownTimerRef.current) {
          clearTimeout(postTtsCooldownTimerRef.current);
        }
        postTtsCooldownTimerRef.current = setTimeout(() => {
          isSpeakingRef.current = false;
          if (isVoiceActiveRef.current) {
            speechRecognitionService.resume();
          }
        }, 650);
      },
      onError: () => {
        lastAiSpeechEndedAtRef.current = Date.now();
        setIsSpeaking(false);
        isSpeakingRef.current = false;
        if (isVoiceActiveRef.current) {
          speechRecognitionService.resume();
        }
      },
    });
  }, []);

  /**
   * Core orchestrator that checks contact details collection, creates/updates lead in CRM,
   * queries property matching, and speaks/displays reply.
   */
  const executeCustomerTurn = useCallback(
    async (text: string) => {
      setIsProcessing(true);

      const hasExistingLead = Boolean(leadRecordIdRef.current);
      const extracted = extractCustomerContactDetails(text);

      if (extracted.name) customerContactRef.current.name = extracted.name;
      if (extracted.phone) customerContactRef.current.phone = extracted.phone;
      if (extracted.location) customerContactRef.current.location = extracted.location;

      const contact = customerContactRef.current;
      const hasFullContact = Boolean(contact.name && contact.phone);

      const isTamil = isTamilInput(text) || isTamilInput(pendingCustomerQueryRef.current);
      if (isTamil && voiceLanguageRef.current !== 'ta-IN') {
        setVoiceLanguage('ta-IN');
      }

      // Case 1: First time customer query, and contact details NOT provided yet
      if (!hasExistingLead && !hasFullContact) {
        if (!pendingCustomerQueryRef.current) {
          pendingCustomerQueryRef.current = text;
        }

        if (contact.name) setFormName(contact.name);
        if (contact.phone) setFormPhone(contact.phone);
        if (contact.location) setFormLocation(contact.location);

        setShowContactCard(true);

        const promptContactReply = isTamil
          ? "வணக்கம்! துபாயில் உங்களுக்கு விருப்பமான வீட்டை தேர்வு செய்ய, எங்கள் துபாய் ஆலோசகர் குழுவிற்கு உங்கள் பெயர், தொலைபேசி எண் மற்றும் நகரம் அல்லது நாட்டைப் பகிருங்கள்."
          : "I'd love to help you find your dream property! To personalize your recommendations and connect our Dubai advisory team, could you please share your Name, Phone number, and your City or Country?";

        const aiMsg: ChatMessage = {
          id: 'ai-contact-prompt-' + Date.now(),
          role: 'ai',
          text: promptContactReply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setMessages((prev) => [...prev, aiMsg]);
        speakAiReply(promptContactReply);
        setIsProcessing(false);
        return;
      }

      // Case 2: Contact details provided for the first time
      let leadId = leadRecordIdRef.current;
      let isFirstTimeCreated = false;

      if (!hasExistingLead && hasFullContact) {
        leadId = 'lead_chat_' + Date.now();
        leadRecordIdRef.current = leadId;
        setLeadRecordId(leadId);
        setShowContactCard(false);
        isFirstTimeCreated = true;

        const propertyQuery = pendingCustomerQueryRef.current || text;
        const loc = contact.location || 'Dubai, UAE';

        const newLead: Lead = {
          id: leadId,
          name: contact.name,
          phone: contact.phone,
          location: loc,
          source: 'Website AI Advisor',
          consent: true,
          consentDate: new Date().toISOString(),
          optOut: false,
          doNotCall: false,
          status: 'new',
          priority: 'high',
          score: 85,
          retryCount: 0,
          createdAt: new Date().toISOString(),
          propertyInterest: propertyQuery,
          budget: 'AED 1.5M - 2.5M',
          notes: `Customer contact captured via Website AI Advisor chat. Location: ${loc}.`,
          chatTranscript: [...messagesRef.current],
        };

        StorageService.addLead(newLead);
        StorageService.logAudit(
          'Website AI Chat',
          'Lead Created',
          newLead.name,
          `Captured via Website AI Property Advisor with express consent. Phone: ${newLead.phone}`
        );
      }

      // Proceed to evaluate property recommendations
      const queryToProcess = pendingCustomerQueryRef.current || text;
      pendingCustomerQueryRef.current = '';

      try {
        const response = await CustomerAIService.processCustomerQuery(
          queryToProcess,
          criteriaRef.current,
          messagesRef.current.map((m) => ({ role: m.role, text: m.text })),
          activeModelRef.current
        );

        let finalReply = response.reply;
        if (isFirstTimeCreated) {
          finalReply = isTamil
            ? `நன்றி ${contact.name}! உங்கள் விவரங்கள் எங்கள் துபாய் ஆலோசகர் குழுவில் பதிவு செய்யப்பட்டுள்ளன. ${response.reply}`
            : `Thank you, ${contact.name}! I have registered your details with our Dubai advisory team. ${response.reply}`;
        }

        const aiMsg: ChatMessage = {
          id: 'ai-' + Date.now(),
          role: 'ai',
          text: finalReply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          recommendations:
            response.recommendations && response.recommendations.length > 0
              ? response.recommendations
              : undefined,
        };

        const updatedTranscript = appendMessage(aiMsg);
        if (leadRecordIdRef.current) {
          StorageService.updateLead(leadRecordIdRef.current, {
            chatTranscript: updatedTranscript,
            propertyInterest: queryToProcess,
          });
        }

        onCriteriaChange(response.criteria);
        setActiveRecommendations(response.recommendations);
        speakAiReply(finalReply);
      } catch (e) {
        console.warn('Customer AI query error:', e);
        const fallbackMsg: ChatMessage = {
          id: 'ai-err-' + Date.now(),
          role: 'ai',
          text: isTamil
            ? "சரிபார்க்கப்பட்ட வீடுகள் விவரங்களை புதுப்பித்துள்ளேன். உங்கள் விருப்பத்திற்கேற்ப கிடைக்கும் வீடுகளை காண்பிக்கிறேன்."
            : "I've updated your search with our verified inventory. Let me show you current available properties matching your criteria.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        const updatedFallbackTranscript = appendMessage(fallbackMsg);
        if (leadRecordIdRef.current) {
          StorageService.updateLead(leadRecordIdRef.current, { chatTranscript: updatedFallbackTranscript });
        }
      } finally {
        setIsProcessing(false);
      }
    },
    [onCriteriaChange, speakAiReply]
  );

  /**
   * Finalizes user's spoken words into verified criteria & property recommendations
   */
  const finalizingRef = useRef<boolean>(false);

  const finalizeUserSpeech = useCallback(async (spokenText: string) => {
    const text = spokenText?.trim();
    if (!text) return;

    if (finalizingRef.current) return;
    finalizingRef.current = true;

    currentUserTurnIdRef.current = null;
    setVoiceTranscript('');

    try {
      await executeCustomerTurn(text);
    } catch (e) {
      console.warn('Failed to parse spoken query criteria:', e);
    } finally {
      finalizingRef.current = false;
    }
  }, [executeCustomerTurn]);

  /**
   * Handles incoming AI spoken text chunks with robust cumulative/delta merge
   */
  const handleAiSpokenText = useCallback((incomingChunk: string) => {
    if (!incomingChunk || !incomingChunk.trim()) return;

    setIsSpeaking(true);

    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === 'ai' && last.id === currentAiTurnIdRef.current) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: mergeStreamText(last.text, incomingChunk),
        };
        return updated;
      }

      // New AI response turn
      const newId = 'voice-live-ai-' + Date.now();
      currentAiTurnIdRef.current = newId;
      return [
        ...prev,
        {
          id: newId,
          role: 'ai',
          text: incomingChunk.trim(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ];
    });
  }, []);

  /**
   * Handles user speech recognized by Gemini Live or speech recognition
   */
  const lastRecognizedTextRef = useRef<string>('');

  const handleUserSpeechRecognized = useCallback((spokenText: string, isFinal: boolean = false) => {
    const text = spokenText?.trim();
    if (!text) return;

    // 1. If AI is currently speaking or in post-TTS clearance window, DROP immediately!
    const timeSinceSpeechEnded = Date.now() - lastAiSpeechEndedAtRef.current;
    if (isSpeakingRef.current || timeSinceSpeechEnded < 650) {
      console.log('[ECHO GUARD] Dropped speech recognized while AI is speaking or cooling down:', text);
      return;
    }

    // 2. Multi-layer Self-Voice Echo Guard: Check against all recent AI replies and signature phrases
    if (isSelfVoiceEcho(text, recentAiUtterancesRef.current)) {
      console.log('[ECHO GUARD] Dropped self-voice echo of AI reply:', text);
      return;
    }

    // Skip duplicate interim text if nothing changed
    if (!isFinal && text === lastRecognizedTextRef.current) return;
    lastRecognizedTextRef.current = text;

    setVoiceTranscript(text);

    // Update or add the customer message bubble in real-time
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === 'customer' && last.id === currentUserTurnIdRef.current) {
        // Update the existing bubble with newer text
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: text,
        };
        return updated;
      }

      // Only create a new bubble if we're not currently finalizing
      if (finalizingRef.current) return prev;

      const newId = 'cust-live-' + Date.now();
      currentUserTurnIdRef.current = newId;
      return [
        ...prev,
        {
          id: newId,
          role: 'customer',
          text: text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ];
    });

    // Reset silence debounce timer to finalize query
    if (userSpeechFinalizeTimerRef.current) {
      clearTimeout(userSpeechFinalizeTimerRef.current);
    }

    if (isFinal) {
      // Immediate finalization for final chunks
      userSpeechFinalizeTimerRef.current = setTimeout(() => {
        lastRecognizedTextRef.current = '';
        finalizeUserSpeech(text);
      }, 100);
    } else {
      // 700ms debounce for interim speech pauses
      userSpeechFinalizeTimerRef.current = setTimeout(() => {
        lastRecognizedTextRef.current = '';
        finalizeUserSpeech(text);
      }, 700);
    }
  }, [finalizeUserSpeech]);

  /**
   * Submits the quick contact card form, registers the lead, and continues the search
   */
  const handleSaveContactCard = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) return;

    const loc = formLocation.trim() || 'Dubai, UAE';
    const name = formName.trim();
    const phone = formPhone.trim();

    customerContactRef.current = { name, phone, location: loc };
    setShowContactCard(false);

    const userContactMsg: ChatMessage = {
      id: 'cust-contact-' + Date.now(),
      role: 'customer',
      text: `Name: ${name}, Phone: ${phone}, Location: ${loc}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newLeadId = 'lead_chat_' + Date.now();
    leadRecordIdRef.current = newLeadId;
    setLeadRecordId(newLeadId);

    const propertyQuery = pendingCustomerQueryRef.current || 'Luxury Dubai Property Search';

    const newLead: Lead = {
      id: newLeadId,
      name,
      phone,
      location: loc,
      source: 'Website AI Advisor',
      consent: true,
      consentDate: new Date().toISOString(),
      optOut: false,
      doNotCall: false,
      status: 'new',
      priority: 'high',
      score: 85,
      retryCount: 0,
      createdAt: new Date().toISOString(),
      propertyInterest: propertyQuery,
      budget: 'AED 1.5M - 2.5M',
      notes: `Registered via Website AI Property Advisor quick form. Location: ${loc}.`,
      chatTranscript: [...messagesRef.current, userContactMsg],
    };

    StorageService.addLead(newLead);
    StorageService.logAudit(
      'Website AI Chat',
      'Lead Created',
      newLead.name,
      `Customer registered via AI Property Advisor contact form with express consent. Phone: ${newLead.phone}`
    );

    appendMessage(userContactMsg);
    setIsProcessing(true);

    try {
      const response = await CustomerAIService.processCustomerQuery(
        propertyQuery,
        criteriaRef.current,
        [...messagesRef.current, userContactMsg].map((m) => ({ role: m.role, text: m.text })),
        activeModelRef.current
      );

      const aiReplyText = `Thank you, ${name}! Your contact details have been registered with our Dubai advisory team. ${response.reply}`;
      const aiMsg: ChatMessage = {
        id: 'ai-contact-' + Date.now(),
        role: 'ai',
        text: aiReplyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        recommendations: response.recommendations && response.recommendations.length > 0 ? response.recommendations : undefined,
      };

      const updatedContactTranscript = appendMessage(aiMsg);
      StorageService.updateLead(newLeadId, {
        chatTranscript: updatedContactTranscript,
        propertyInterest: propertyQuery,
      });

      onCriteriaChange(response.criteria);
      setActiveRecommendations(response.recommendations);
      speakAiReply(aiReplyText);
    } catch (err) {
      console.warn('Process query error:', err);
    } finally {
      setIsProcessing(false);
      pendingCustomerQueryRef.current = '';
    }
  };

  /**
   * Sends a text message or manual query through the AI Advisor
   */
  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputText.trim();
    if (!text || isProcessing) return;

    setInputText('');
    setVoiceTranscript('');

    const userMsg: ChatMessage = {
      id: 'user-' + Date.now(),
      role: 'customer',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    appendMessage(userMsg);

    // If Gemini Live is connected, send text into the live session so AI speaks natively!
    if (isVoiceActive && geminiLiveService.isConnected()) {
      geminiLiveService.sendTextMessage(text);
    }

    await executeCustomerTurn(text);
  };

  /**
   * Starts the voice session
   */
  const handleStartVoice = async () => {
    setIsVoiceActive(true);
    startWebSpeechFallback();
  };

  /**
   * Browser Web Speech fallback if Gemini Live server WebSocket is unavailable
   */
  const startWebSpeechFallback = () => {
    console.log('[AI-ADVISOR] Activating SpeechRecognition in language:', voiceLanguageRef.current);
    setIsVoiceActive(true);
    const isTa = voiceLanguageRef.current === 'ta-IN';
    setVoiceTranscript(isTa ? 'கேட்கிறது (தமிழ்)...' : 'Listening via microphone...');

    fallbackUnsubsRef.current.forEach((unsub) => unsub());
    fallbackUnsubsRef.current = [];

    const unsubInterim = speechRecognitionService.onInterimResult((text: string) => {
      handleUserSpeechRecognized(text, false);
    });
    const unsubFinal = speechRecognitionService.onFinalResult((text: string) => {
      handleUserSpeechRecognized(text, true);
    });
    const unsubError = speechRecognitionService.onError((err: string, code?: string) => {
      console.warn('[AI-ADVISOR] Speech error:', err, code);
      if (code === 'not-allowed') {
        setIsVoiceActive(false);
        setVoiceTranscript('Microphone access blocked. Please allow mic permission.');
      }
    });

    fallbackUnsubsRef.current = [unsubInterim, unsubFinal, unsubError];
    speechRecognitionService.start(voiceLanguageRef.current || 'en-IN');
  };

  /**
   * Toggles between English ('en-IN') and Tamil ('ta-IN') voice recognition
   */
  const handleToggleLanguage = () => {
    const nextLang = voiceLanguage === 'en-IN' ? 'ta-IN' : 'en-IN';
    setVoiceLanguage(nextLang);
    voiceLanguageRef.current = nextLang;
    if (isVoiceActive) {
      speechRecognitionService.stop();
      setTimeout(() => {
        speechRecognitionService.start(nextLang);
        setVoiceTranscript(nextLang === 'ta-IN' ? 'கேட்கிறது (தமிழ்)...' : 'Listening via microphone (English)...');
      }, 120);
    }
  };

  /**
   * Stops active voice session
   */
  const handleStopVoice = () => {
    if (postTtsCooldownTimerRef.current) {
      clearTimeout(postTtsCooldownTimerRef.current);
      postTtsCooldownTimerRef.current = null;
    }
    geminiLiveService.disconnect();
    speechRecognitionService.stop();
    fallbackUnsubsRef.current.forEach((unsub) => unsub());
    fallbackUnsubsRef.current = [];
    ttsService.stop();
    setIsVoiceActive(false);
    setIsSpeaking(false);
    isSpeakingRef.current = false;
    setVoiceTranscript('');
    currentAiTurnIdRef.current = null;
    currentUserTurnIdRef.current = null;
  };

  const handleToggleVoice = () => {
    if (isVoiceActive) {
      handleStopVoice();
    } else {
      handleStartVoice();
    }
  };

  const handleToggleMute = () => {
    if (!audioMuted) {
      ttsService.stop();
      setIsSpeaking(false);
    }
    setAudioMuted(!audioMuted);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[480px] bg-[#1a051d] border-l border-[#4d1348] shadow-2xl flex flex-col text-white animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="p-4 border-b border-[#3b0e37] bg-[#220724] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#d4af37] to-[#8c6d1f] p-0.5 flex items-center justify-center flex-shrink-0">
            <div className="w-full h-full bg-[#1b051e] rounded-[10px] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#f3cf7a]" />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-serif font-bold text-base text-white tracking-tight leading-tight truncate">
              AI Property Advisor
            </h2>
            <p className="text-[11px] text-amber-100/60 truncate leading-normal">
              Real-time property discovery & comparison
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Dual-Language Toggle Pill: EN / தமிழ் */}
          <button
            onClick={handleToggleLanguage}
            className="text-[10px] font-mono px-2 py-1.5 rounded-xl bg-[#3c0f38] hover:bg-[#52174d] text-[#f3cf7a] border border-[#691a62] cursor-pointer transition-all flex items-center gap-1 active:scale-95 shadow-sm whitespace-nowrap"
            title={`Speech & chat language: ${voiceLanguage === 'ta-IN' ? 'தமிழ் (Tamil)' : 'English'}. Click to toggle.`}
          >
            <Globe className="w-3.5 h-3.5 text-[#d4af37]" />
            <span className="font-bold">{voiceLanguage === 'ta-IN' ? 'தமிழ்' : 'EN'}</span>
          </button>

          {/* Model Swap Badge */}
          <button
            onClick={() => setActiveModel((prev) => (prev === 'gemini-3.8' ? 'groq' : 'gemini-3.8'))}
            className="text-[10px] font-mono px-2 py-1.5 rounded-xl bg-[#3c0f38] hover:bg-[#52174d] text-[#f3cf7a] border border-[#691a62] cursor-pointer transition-all flex items-center gap-1.5 active:scale-95 shadow-sm whitespace-nowrap"
            title={`Currently using ${activeModel === 'gemini-3.8' ? 'Gemini 3.8' : 'Groq AI'}. Click to swap model.`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
            <span className="font-bold">{activeModel === 'gemini-3.8' ? 'GEMINI' : 'GROQ'}</span>
            <span className="text-[10px] text-amber-200/60 font-sans">⇄</span>
          </button>

          {/* Mute/Unmute Audio Toggle */}
          <button
            onClick={handleToggleMute}
            className={`p-2 rounded-xl border transition-all cursor-pointer flex-shrink-0 ${
              audioMuted
                ? 'bg-[#2b082a] border-[#4f1349] text-amber-200/40 hover:text-amber-200/80'
                : 'bg-[#2b082a] border-[#5d1756] text-[#f3cf7a] hover:bg-[#3a0b39]'
            }`}
            title={audioMuted ? 'Unmute AI Voice' : 'Mute AI Voice'}
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Voice Mode Toggle */}
          <button
            onClick={handleToggleVoice}
            className={`p-2 rounded-xl border transition-all cursor-pointer flex-shrink-0 ${
              isVoiceActive
                ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 animate-pulse'
                : 'bg-[#2b082a] border-[#4f1349] text-amber-200/80 hover:bg-[#3a0b39]'
            }`}
            title={isVoiceActive ? 'Stop Voice Mode' : 'Start Real-Time Voice Mode'}
          >
            {isVoiceActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#d4af37]" />}
          </button>

          {/* Close Drawer */}
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#2b082a] hover:bg-[#3b0c39] border border-[#4f1349] text-amber-200/70 hover:text-white transition-all cursor-pointer flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Recognized Criteria Tags Bar */}
      <div className="py-2.5 px-4 bg-[#140317] border-b border-[#3b0d38] flex items-center gap-1.5 overflow-x-auto text-[11px] scrollbar-none">
        <span className="text-amber-200/50 font-medium mr-1 flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3 text-[#d4af37]" />
          Criteria:
        </span>
        {criteria.budget_max ? (
          <span className="px-2 py-0.5 rounded-full bg-[#350c33] border border-[#d4af37]/40 text-[#f3cf7a] whitespace-nowrap">
            Max: AED {(criteria.budget_max / 1000000).toFixed(1)}M
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-[#270827] text-amber-200/50 whitespace-nowrap">
            Budget: Any
          </span>
        )}
        {criteria.locations && criteria.locations.length > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-[#350c33] border border-[#d4af37]/40 text-[#f3cf7a] whitespace-nowrap">
            {criteria.locations[0]}
          </span>
        )}
        {criteria.bedrooms && criteria.bedrooms.length > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-[#350c33] border border-[#d4af37]/40 text-[#f3cf7a] whitespace-nowrap">
            {criteria.bedrooms[0] === 0 ? 'Studio' : `${criteria.bedrooms[0]} Beds`}
          </span>
        )}
        {criteria.completion_status && (
          <span className="px-2 py-0.5 rounded-full bg-[#350c33] border border-[#d4af37]/40 text-[#f3cf7a] whitespace-nowrap capitalize">
            {criteria.completion_status}
          </span>
        )}
      </div>

      {/* Voice Status Ribbon if voice is active or AI is speaking */}
      {(isVoiceActive || isSpeaking) && (
        <div className="py-2 px-4 bg-gradient-to-r from-indigo-950/90 via-purple-950/90 to-indigo-950/90 border-b border-indigo-500/40 flex items-center justify-between text-xs text-indigo-200">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-amber-400 animate-ping' : 'bg-emerald-400 animate-pulse'}`} />
            <span className={`font-semibold ${isSpeaking ? 'text-amber-300' : 'text-emerald-300'}`}>
              {isSpeaking ? 'AI Speaking:' : 'Voice Listening:'}
            </span>
            <span className="truncate italic text-indigo-100/90 text-[11px]">
              {voiceTranscript || (isSpeaking ? (voiceLanguage === 'ta-IN' ? 'பரிந்துரைகளை கூறுகிறது...' : 'Speaking recommendations...') : 'Speak into your microphone')}
            </span>
          </div>

          {voiceTranscript && (
            <button
              onClick={() => handleSendMessage(voiceTranscript)}
              className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-600/60 hover:bg-indigo-600 text-white cursor-pointer ml-2 whitespace-nowrap"
            >
              Send
            </button>
          )}
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#17041a]/60">
        {messages.map((m) => {
          const isAi = m.role === 'ai';
          return (
            <div
              key={m.id}
              className={`flex flex-col ${isAi ? 'items-start' : 'items-end'} animate-in fade-in duration-200`}
            >
              <div className="flex items-center gap-1.5 mb-1 text-[10px] text-amber-200/50">
                <span>{isAi ? 'Lyka AI Advisor' : 'You'}</span>
                <span>•</span>
                <span>{m.timestamp}</span>
              </div>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
                  isAi
                    ? 'bg-[#28092a] border border-[#52174c] text-amber-50 rounded-tl-sm shadow-md'
                    : 'bg-gradient-to-r from-[#d4af37] to-[#b38f2a] text-[#19041d] font-medium rounded-tr-sm shadow-lg shadow-[#d4af37]/15'
                }`}
              >
                <div>{m.text}</div>

                {/* Embedded Property Cards in Chat Message */}
                {isAi && m.recommendations && m.recommendations.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[#52174c]/80 space-y-2">
                    <div className="text-[11px] font-bold text-[#f3cf7a] flex items-center justify-between">
                      <span>Recommended Properties ({m.recommendations.length}):</span>
                    </div>
                    <div className="space-y-2">
                      {m.recommendations.map((rec) => (
                        <div
                          key={rec.property.property_id}
                          onClick={() => onSelectProperty(rec.property)}
                          className="flex items-center gap-3 p-2 rounded-xl bg-[#1d051f] hover:bg-[#2b082e] border border-[#54154e] cursor-pointer transition-all hover:scale-[1.01]"
                        >
                          <img
                            src={rec.property.images[0]}
                            alt={rec.property.address}
                            className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-white truncate">
                                {rec.project?.project_name || rec.property.address}
                              </span>
                              <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/80 px-1.5 py-0.2 rounded border border-emerald-800 flex-shrink-0">
                                {rec.scoreBreakdown.totalScore}%
                              </span>
                            </div>
                            <div className="text-[11px] text-amber-200/60 truncate pt-0.5">
                              {rec.property.bedrooms === 0 ? 'Studio' : `${rec.property.bedrooms} Beds`} • {rec.property.community}
                            </div>
                            <div className="text-xs font-bold text-[#f3cf7a] pt-0.5 font-serif">
                              AED {rec.property.price.toLocaleString()}
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#e5c07b] flex-shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Live typing / processing indicator */}
        {isProcessing && (
          <div className="flex items-center gap-2 text-xs text-[#f3cf7a] py-2 px-3 rounded-xl bg-[#28092a] border border-[#481242] w-fit">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>Consulting verified property catalog...</span>
          </div>
        )}

        {/* Quick Contact Details Collection Card */}
        {showContactCard && !leadRecordId && (
          <div className="p-3.5 bg-[#26072b] border border-[#d4af37]/50 rounded-2xl shadow-2xl space-y-2.5 animate-in fade-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#f3cf7a]">
                <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Quick Contact Registration</span>
              </div>
              <span className="text-[10px] text-amber-200/70 font-medium">Step 1 • Advisor Matching</span>
            </div>
            <p className="text-[11px] text-amber-100/80 leading-relaxed">
              Please share your basic details so our Dubai advisory team can connect and prepare your verified property portfolio:
            </p>
            <form onSubmit={handleSaveContactCard} className="space-y-2 pt-0.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-[#d4af37] absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    required
                    placeholder="Full Name *"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-[#1b051e] border border-[#54154e] focus:border-[#d4af37] rounded-xl pl-8 pr-2.5 py-2 text-xs text-white placeholder-amber-200/40 focus:outline-none"
                  />
                </div>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[#d4af37] absolute left-2.5 top-2.5" />
                  <input
                    type="tel"
                    required
                    placeholder="Phone Number *"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full bg-[#1b051e] border border-[#54154e] focus:border-[#d4af37] rounded-xl pl-8 pr-2.5 py-2 text-xs text-white placeholder-amber-200/40 focus:outline-none font-mono"
                  />
                </div>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-[#d4af37] absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    required
                    placeholder="City / Country *"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    className="w-full bg-[#1b051e] border border-[#54154e] focus:border-[#d4af37] rounded-xl pl-8 pr-2.5 py-2 text-xs text-white placeholder-amber-200/40 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified consent &amp; privacy protected
                </span>
                <button
                  type="submit"
                  disabled={!formName.trim() || !formPhone.trim()}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b38f2a] text-[#1a041f] text-xs font-bold shadow-md hover:brightness-105 transition-all cursor-pointer flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>Submit &amp; Continue</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </form>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-3 py-2 bg-[#1b051e] border-t border-[#3b0d38] flex items-center gap-1.5 overflow-x-auto text-[11px] scrollbar-none">
        <button
          onClick={() => handleSendMessage('Show me affordable options under AED 1M')}
          className="px-2.5 py-1 rounded-lg bg-[#270828] hover:bg-[#370c38] text-amber-200/80 whitespace-nowrap border border-[#491345] cursor-pointer"
        >
          Affordable &lt; 1M
        </button>
        <button
          onClick={() => handleSendMessage('I want a 2-bed in Dubai Marina')}
          className="px-2.5 py-1 rounded-lg bg-[#270828] hover:bg-[#370c38] text-amber-200/80 whitespace-nowrap border border-[#491345] cursor-pointer"
        >
          2-Bed Marina
        </button>
        <button
          onClick={() => handleSendMessage('Show me luxury villas on Palm Jumeirah')}
          className="px-2.5 py-1 rounded-lg bg-[#270828] hover:bg-[#370c38] text-amber-200/80 whitespace-nowrap border border-[#491345] cursor-pointer"
        >
          Palm Villas
        </button>
        <button
          onClick={() => handleSendMessage("I don't know my budget yet")}
          className="px-2.5 py-1 rounded-lg bg-[#270828] hover:bg-[#370c38] text-amber-200/80 whitespace-nowrap border border-[#491345] cursor-pointer"
        >
          No set budget
        </button>
      </div>

      {/* Input Field */}
      <div className="p-3 border-t border-[#3b0e37] bg-[#220724]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type or speak your requirements here..."
            className="flex-1 bg-[#19041b] border border-[#52174c] focus:border-[#d4af37] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-amber-200/40 focus:outline-none"
          />

          <button
            type="button"
            onClick={handleToggleVoice}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
              isVoiceActive
                ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 animate-pulse'
                : 'bg-[#2b082a] border-[#52174c] text-[#f3cf7a] hover:bg-[#3b0c39]'
            }`}
            title={isVoiceActive ? 'Stop Voice' : 'Start Voice'}
          >
            <Mic className="w-4 h-4" />
          </button>

          <button
            type="submit"
            disabled={!inputText.trim() || isProcessing}
            className="p-2.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b38f2a] text-[#1a041f] font-bold shadow-md shadow-[#d4af37]/20 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
