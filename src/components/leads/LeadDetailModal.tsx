import React, { useState } from 'react';
import {
  X,
  Phone,
  Calendar,
  Shield,
  ShieldAlert,
  Clock,
  DollarSign,
  MapPin,
  FileText,
  User,
  CheckCircle,
  AlertTriangle,
  History,
  Send,
  MessageSquare,
} from 'lucide-react';
import { Lead, Call } from '../../types';

interface LeadDetailModalProps {
  lead: Lead | null;
  onClose: () => void;
  onStartCall: (lead: Lead) => void;
  onToggleBlock: (lead: Lead) => void;
  onScheduleCallback: (lead: Lead) => void;
  calls: Call[];
  onAddNote: (leadId: string, note: string) => void;
}

export const LeadDetailModal: React.FC<LeadDetailModalProps> = ({
  lead,
  onClose,
  onStartCall,
  onToggleBlock,
  onScheduleCallback,
  calls,
  onAddNote,
}) => {
  const [newNote, setNewNote] = useState('');

  if (!lead) return null;

  const leadCalls = calls.filter((c) => c.leadId === lead.id);
  const latestCall = leadCalls[0];

  const handleSaveNote = () => {
    if (newNote.trim()) {
      onAddNote(lead.id, newNote.trim());
      setNewNote('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-[#EDE3EA] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl text-[#2B0F22] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-[#EDE3EA] flex items-center justify-between bg-[#FAF7F9]">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#FBF3E0] border border-[#E6C27A]/50 flex items-center justify-center text-[#B98A2E] shadow-2xs">
              <User className="w-5 h-5 text-[#B98A2E]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#2B0F22]">{lead.name}</h2>
                <span className="text-xs font-mono text-[#B98A2E] bg-white px-2 py-0.5 rounded-full border border-[#EDE3EA] font-semibold">
                  {lead.phone}
                </span>
                {lead.callOutcome && (
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                      lead.callOutcome === 'HOT'
                        ? 'bg-[#FEECEE] text-[#991B1B] border-[#FDB8BF]'
                        : lead.callOutcome === 'WARM'
                        ? 'bg-[#FEF7EC] text-[#92400E] border-[#FCE1B6]'
                        : 'bg-[#FAF7F9] text-[#6B5563] border-[#EDE3EA]'
                    }`}
                  >
                    {lead.callOutcome}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B5563] mt-0.5">
                Lead ID: <span className="font-mono text-[#2B0F22]">{lead.id}</span> • Source:{' '}
                <span className="text-[#2B0F22] font-medium">{lead.source}</span>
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

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onStartCall(lead)}
              className="staff-btn-gold flex items-center gap-1.5 px-4 py-2 text-xs font-bold shadow-xs cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5 text-[#2E0D25]" />
              <span>Start Test Call</span>
            </button>
            <button
              onClick={() => onScheduleCallback(lead)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-semibold border border-[#EDE3EA] cursor-pointer transition-colors"
            >
              <Calendar className="w-3.5 h-3.5 text-[#B98A2E]" />
              <span>Schedule Callback</span>
            </button>
            <button
              onClick={() => onToggleBlock(lead)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                lead.optOut || lead.status === 'blocked'
                  ? 'bg-[#E8F8F0] text-[#166534] border-[#A6E8C8]'
                  : 'bg-[#FEECEE] text-[#991B1B] border-[#FDB8BF] hover:bg-[#fed7db]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {lead.optOut || lead.status === 'blocked' ? 'Unblock Number' : 'Add to Block List'}
              </span>
            </button>
          </div>

          {/* Lead Data Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 space-y-2">
              <span className="font-bold text-[#2B0F22] block border-b border-[#EDE3EA] pb-1.5">
                Lead Information &amp; Criteria
              </span>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Budget Range:</span>
                <span className="font-semibold text-[#166534]">{lead.budget || 'Not specified'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Location Interest:</span>
                <span className="font-semibold text-[#4E1A3D]">{lead.location || 'Undecided'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Property Category:</span>
                <span className="text-[#2B0F22] font-medium">{lead.propertyInterest || 'Residential'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Decision Timeline:</span>
                <span className="text-[#B98A2E] font-semibold">{lead.timeline || 'Exploring'}</span>
              </div>
            </div>

            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 space-y-2">
              <span className="font-bold text-[#2B0F22] block border-b border-[#EDE3EA] pb-1.5">
                Compliance &amp; Express Consent
              </span>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Express Consent:</span>
                <span className={lead.consent ? 'text-[#166534] font-bold' : 'text-[#991B1B] font-bold'}>
                  {lead.consent ? 'Verified (Yes)' : 'No Consent'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Consent Date:</span>
                <span className="font-mono text-[#2B0F22]">{lead.consentDate || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Opt-Out Status:</span>
                <span className={lead.optOut ? 'text-[#991B1B] font-bold' : 'text-[#2B0F22]'}>
                  {lead.optOut ? 'Opted Out (Blocked)' : 'No (Active)'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5563]">Do Not Call (DNC):</span>
                <span className={lead.doNotCall ? 'text-[#991B1B] font-bold' : 'text-[#2B0F22]'}>
                  {lead.doNotCall ? 'Registered DNC' : 'Clean'}
                </span>
              </div>
            </div>
          </div>

          {/* Latest Call Summary if available */}
          {latestCall && (
            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 text-xs space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-[#2B0F22] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#B98A2E]" />
                  <span>Latest Call Outcome ({latestCall.outcome} - {latestCall.score}/100)</span>
                </span>
                <span className="text-[#6B5563] font-mono text-[11px]">{latestCall.duration}s</span>
              </div>
              <p className="text-[#2B0F22] italic bg-white p-3 rounded-xl border border-[#EDE3EA] text-[11px] leading-relaxed">
                "{latestCall.summary}"
              </p>
              <div className="mt-2 text-[11px] text-[#6B5563]">
                <strong className="text-[#2B0F22]">Next Action:</strong> {latestCall.nextAction}
              </div>
            </div>
          )}

          {/* Website AI Chat Transcript if available */}
          {lead.chatTranscript && lead.chatTranscript.length > 0 && (
            <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#2B0F22] flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#B98A2E]" />
                  <span>Website AI Chat Transcript ({lead.chatTranscript.length} messages)</span>
                </span>
                <span className="text-[10px] text-[#166534] bg-[#E8F8F0] px-2 py-0.5 rounded-full border border-[#A6E8C8] font-bold">
                  Source: {lead.source}
                </span>
              </div>
              <div className="max-h-48 overflow-y-auto space-y-2 p-3 bg-white rounded-xl border border-[#EDE3EA]">
                {lead.chatTranscript.map((msg, idx) => (
                  <div
                    key={msg.id || idx}
                    className={`p-2.5 rounded-xl text-[11px] leading-relaxed ${
                      msg.role === 'customer'
                        ? 'bg-[#FBF3E0] border border-[#E6C27A]/50 text-[#2B0F22] ml-4'
                        : 'bg-[#FAF7F9] border border-[#EDE3EA] text-[#2B0F22] mr-4'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] opacity-70 mb-0.5">
                      <span className="font-bold">{msg.role === 'customer' ? lead.name : 'Lyka AI Advisor'}</span>
                      <span>{msg.timestamp || ''}</span>
                    </div>
                    <div>{msg.text}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes & Comments */}
          <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 text-xs space-y-2">
            <span className="font-bold text-[#2B0F22] block">Agent Notes</span>
            <p className="text-[#2B0F22] bg-white p-2.5 rounded-xl border border-[#EDE3EA] text-[11px]">
              {lead.notes || 'No notes added yet.'}
            </p>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Append internal agent note..."
                className="flex-1 bg-white border border-[#EDE3EA] rounded-xl px-3 py-1.5 text-xs text-[#2B0F22] placeholder-[#9A8794] focus:outline-none focus:border-[#D4A24C]"
              />
              <button
                onClick={handleSaveNote}
                disabled={!newNote.trim()}
                className="staff-btn-gold px-4 py-1.5 disabled:opacity-40 text-xs font-bold cursor-pointer"
              >
                Add Note
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
