import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  Pause,
  Copy,
  Download,
  Check,
  Phone,
  Clock,
  ShieldCheck,
  Sparkles,
  User,
  DollarSign,
  MapPin,
  Calendar,
} from 'lucide-react';
import { Call } from '../../types';

interface CallDetailModalProps {
  call: Call | null;
  onClose: () => void;
}

export const CallDetailModal: React.FC<CallDetailModalProps> = ({ call, onClose }) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlayingAudio) {
      interval = setInterval(() => {
        setPlayProgress((prev) => {
          if (prev >= 100) {
            setIsPlayingAudio(false);
            return 0;
          }
          return prev + 4;
        });
      }, 400);
    }
    return () => clearInterval(interval);
  }, [isPlayingAudio]);

  if (!call) return null;

  const handleCopyTranscript = () => {
    const text = call.transcript
      .map((t) => `[${t.timestamp}] ${t.role.toUpperCase()}: ${t.text}`)
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTranscript = () => {
    const text = `CALL TRANSCRIPT - LYKA REALTY AI COLD-CALLING AGENT
Call ID: ${call.callId}
Lead: ${call.leadName} (${call.leadPhone})
Outcome: ${call.outcome} | Score: ${call.score}/100
Duration: ${call.duration}s
Summary: ${call.summary}
Next Action: ${call.nextAction}
==================================================
${call.transcript.map((t) => `[${t.timestamp}] ${t.role.toUpperCase()}: ${t.text}`).join('\n')}`;

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript-${call.callId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-[#EDE3EA] rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl text-[#2B0F22] overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 border-b border-[#EDE3EA] flex items-center justify-between bg-[#FAF7F9]">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#FBF3E0] border border-[#E6C27A]/50 flex items-center justify-center text-[#B98A2E] shadow-2xs">
              <Phone className="w-5 h-5 text-[#B98A2E]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#2B0F22]">{call.leadName}</h2>
                <span className="text-xs font-mono text-[#B98A2E] bg-white px-2 py-0.5 rounded-full border border-[#EDE3EA] font-semibold">
                  {call.leadPhone}
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    call.outcome === 'HOT'
                      ? 'bg-[#FEECEE] text-[#991B1B] border-[#FDB8BF]'
                      : call.outcome === 'WARM'
                      ? 'bg-[#FEF7EC] text-[#92400E] border-[#FCE1B6]'
                      : call.outcome === 'COLD'
                      ? 'bg-[#EEF3FF] text-[#1D4ED8] border-[#C8D7FE]'
                      : 'bg-[#FAF7F9] text-[#6B5563] border-[#EDE3EA]'
                  }`}
                >
                  {call.outcome}
                </span>
              </div>
              <p className="text-xs text-[#6B5563] mt-0.5">
                Call ID: <span className="font-mono text-[#2B0F22]">{call.callId}</span> • Duration:{' '}
                <span className="font-mono text-[#2B0F22] font-semibold">{call.duration}s</span> • Delay:{' '}
                <span className="font-mono text-[#D4A24C] font-semibold">{call.responseDelayMs || 640}ms</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#9A8794] hover:text-[#2B0F22] hover:bg-white border border-transparent hover:border-[#EDE3EA] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Simulated Audio Player */}
          <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 flex items-center gap-4 shadow-2xs">
            <button
              onClick={() => setIsPlayingAudio(!isPlayingAudio)}
              className="h-11 w-11 rounded-full staff-btn-gold text-[#2E0D25] flex items-center justify-center shadow-md transition-transform active:scale-95 cursor-pointer shrink-0"
            >
              {isPlayingAudio ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <div className="flex-1">
              <div className="flex items-center justify-between text-xs text-[#6B5563] mb-1.5">
                <span className="flex items-center gap-2 font-semibold text-[#2B0F22]">
                  <span>Audio Recording</span>
                  <span className="text-[10px] bg-[#E8F8F0] text-[#166534] px-2 py-0.5 rounded-full border border-[#A6E8C8] font-bold">
                    HQ STEREO SIMULATION
                  </span>
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#2B0F22]">
                  {Math.round((playProgress / 100) * call.duration)}s / {call.duration}s
                </span>
              </div>
              <div className="w-full bg-[#EDE3EA] h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#E6C27A] to-[#D4A24C] h-full transition-all duration-300"
                  style={{ width: `${playProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Call Summary & Structured Qualification */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4">
              <span className="text-xs font-bold text-[#2B0F22] block mb-1.5">AI Call Summary</span>
              <p className="text-xs text-[#2B0F22] leading-relaxed italic bg-white p-3 rounded-xl border border-[#EDE3EA]">
                "{call.summary || 'Outbound qualification completed.'}"
              </p>
              <div className="mt-3 pt-2.5 border-t border-[#EDE3EA] text-[11px] text-[#6B5563]">
                <strong className="text-[#2B0F22]">Next Action:</strong> {call.nextAction || 'None'}
              </div>
            </div>

            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 space-y-2 text-xs">
              <span className="text-xs font-bold text-[#2B0F22] block mb-1.5">Structured Qualification</span>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Qualification Score:</span>
                <span className="font-mono font-bold text-[#D4A24C]">{call.score}/100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Budget Range:</span>
                <span className="font-semibold text-[#166534]">
                  {call.qualificationData?.budgetRange || 'Unspecified'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Location Fit:</span>
                <span className="font-semibold text-[#4E1A3D]">
                  {call.qualificationData?.preferredLocation || 'Undecided'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Purchase Intent:</span>
                <span className="font-semibold text-[#2B0F22] capitalize">
                  {call.qualificationData?.intentType?.replace('_', ' ') || 'Exploring'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Decision Timeline:</span>
                <span className="font-semibold text-[#B98A2E]">
                  {call.qualificationData?.decisionTimeline || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Full Transcript */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-[#2B0F22] uppercase tracking-wider font-mono">
                Full Call Transcript ({call.transcript.length} turns)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyTranscript}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-medium border border-[#EDE3EA] transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#1FA971]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  onClick={handleDownloadTranscript}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-medium border border-[#EDE3EA] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#B98A2E]" />
                  <span>Download .txt</span>
                </button>
              </div>
            </div>

            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 max-h-72 overflow-y-auto space-y-3">
              {call.transcript.map((msg) => (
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
                  <div className="text-[10px] text-[#6B5563] mb-1 px-1 font-mono">
                    <span className="font-semibold uppercase text-[#2B0F22]">
                      {msg.role === 'ai' ? 'Lyka AI Agent' : msg.role === 'customer' ? call.leadName : 'System'}
                    </span>
                    <span> • {msg.timestamp}</span>
                    {msg.intent && (
                      <span className="ml-1.5 text-[#B98A2E] bg-[#FBF3E0] px-1.5 py-0.5 rounded-full border border-[#E6C27A]/40 text-[9px]">
                        {msg.intent}
                      </span>
                    )}
                  </div>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs ${
                      msg.role === 'ai'
                        ? 'bg-white text-[#2B0F22] border border-[#EDE3EA]'
                        : msg.role === 'customer'
                        ? 'bg-gradient-to-r from-[#4E1A3D] to-[#3B1230] text-white'
                        : 'bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA] text-[11px] w-full text-center'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
