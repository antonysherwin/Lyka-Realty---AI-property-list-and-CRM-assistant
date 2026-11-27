import React from 'react';
import {
  X,
  MessageSquare,
  Phone,
  Sparkles,
  Calendar,
  MapPin,
  ShieldCheck,
  CheckCircle,
  Building2,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { Lead } from '../../types';

interface LeadChatModalProps {
  lead: Lead | null;
  onClose: () => void;
  onStartCall?: (lead: Lead) => void;
}

export const LeadChatModal: React.FC<LeadChatModalProps> = ({
  lead,
  onClose,
  onStartCall,
}) => {
  if (!lead) return null;

  const transcript = lead.chatTranscript || [];
  const isEligible = lead.consent && !lead.optOut && !lead.doNotCall && lead.status !== 'blocked';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-[#EDE3EA] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl text-[#2B0F22] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-[#EDE3EA] bg-[#FAF7F9] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 rounded-2xl bg-[#FBF3E0] border border-[#E6C27A]/50 flex items-center justify-center flex-shrink-0 shadow-2xs">
              <MessageSquare className="w-5 h-5 text-[#B98A2E]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-serif font-bold text-[#2B0F22] tracking-tight">
                  {lead.name}
                </h2>
                <span className="font-mono text-xs text-[#B98A2E] bg-white px-2.5 py-0.5 rounded-full border border-[#EDE3EA] font-semibold">
                  {lead.phone}
                </span>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#E8F8F0] text-[#166534] border border-[#A6E8C8]">
                  {lead.source || 'Website AI Chat'}
                </span>
              </div>
              <p className="text-xs text-[#6B5563] flex items-center gap-2 mt-0.5">
                {lead.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#B98A2E]" />
                    {lead.location}
                  </span>
                )}
                {lead.location && <span>•</span>}
                <span>Recorded: {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString() : 'Recent'}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#9A8794] hover:text-[#2B0F22] hover:bg-white border border-transparent hover:border-[#EDE3EA] transition-all cursor-pointer flex-shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lead Summary Ribbon */}
        <div className="px-5 py-2.5 bg-white border-b border-[#EDE3EA] flex items-center justify-between text-xs text-[#6B5563] flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[#2B0F22] font-semibold">Interest:</span>
            <span className="text-[#B98A2E] font-bold">{lead.propertyInterest || 'General Dubai Real Estate'}</span>
            {lead.budget && (
              <>
                <span>•</span>
                <span className="text-[#166534] font-semibold">{lead.budget}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#166534] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1FA971]" />
            <span>Express Consent Verified</span>
          </div>
        </div>

        {/* Chat Transcript Scroll Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-[#FAF7F9]">
          {transcript.length === 0 ? (
            <div className="py-12 text-center text-[#9A8794] space-y-2">
              <MessageSquare className="w-8 h-8 mx-auto text-[#9A8794]/40" />
              <p className="text-sm font-semibold text-[#2B0F22]">No Website Chat Transcript Found</p>
              <p className="text-xs max-w-sm mx-auto text-[#6B5563]">
                This lead was acquired via <span className="text-[#B98A2E] font-semibold">{lead.source}</span>.
                Real-time chat transcripts are recorded automatically when visitors consult the AI Property Advisor on the website.
              </p>
            </div>
          ) : (
            transcript.map((msg, index) => {
              const isAi = msg.role === 'ai';
              return (
                <div
                  key={msg.id || index}
                  className={`flex flex-col ${isAi ? 'items-start' : 'items-end'} animate-in fade-in duration-150`}
                >
                  <div className="flex items-center gap-1.5 mb-1 text-[10px] text-[#6B5563]">
                    <span className="font-semibold text-[#2B0F22]">{isAi ? 'Lyka AI Advisor' : lead.name}</span>
                    <span>•</span>
                    <span>{msg.timestamp || 'Recorded'}</span>
                  </div>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap break-words shadow-2xs ${
                      isAi
                        ? 'bg-white border border-[#EDE3EA] text-[#2B0F22] rounded-tl-sm'
                        : 'bg-gradient-to-r from-[#4E1A3D] to-[#3B1230] text-white rounded-tr-sm'
                    }`}
                  >
                    <div>{msg.text}</div>

                    {/* If property recommendations are attached */}
                    {isAi && msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-[#EDE3EA] space-y-2">
                        <div className="text-[11px] font-bold text-[#B98A2E]">
                          Recommended Properties ({msg.recommendations.length}):
                        </div>
                        <div className="space-y-1.5">
                          {msg.recommendations.map((rec: any, rIdx: number) => (
                            <div
                              key={rec?.property?.property_id || rIdx}
                              className="p-2.5 rounded-xl bg-[#FAF7F9] border border-[#EDE3EA] text-xs flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-[#2B0F22] truncate">
                                  {rec?.project?.project_name || rec?.property?.address || 'Verified Property'}
                                </div>
                                <div className="text-[10px] text-[#6B5563]">
                                  {rec?.property?.community} • AED {rec?.property?.price?.toLocaleString?.() || 'POA'}
                                </div>
                              </div>
                              {rec?.scoreBreakdown?.totalScore && (
                                <span className="font-mono text-[10px] font-bold text-[#166534] bg-[#E8F8F0] px-2 py-0.5 rounded-full border border-[#A6E8C8]">
                                  {rec.scoreBreakdown.totalScore}%
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#EDE3EA] bg-[#FAF7F9] flex items-center justify-between gap-3">
          <div className="text-xs text-[#6B5563]">
            Total Messages: <span className="font-mono text-[#D4A24C] font-bold">{transcript.length}</span>
          </div>

          <div className="flex items-center gap-2">
            {onStartCall && isEligible && (
              <button
                onClick={() => {
                  onClose();
                  onStartCall(lead);
                }}
                className="staff-btn-gold flex items-center gap-1.5 px-4 py-2 text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5 text-[#2E0D25]" />
                <span>Call Lead with AI</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white hover:bg-[#FAF7F9] text-[#2B0F22] border border-[#EDE3EA] text-xs font-semibold transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
