import React, { useState } from 'react';
import {
  Flame,
  PhoneCall,
  Calendar,
  CheckCircle,
  X,
  FileText,
  UserCheck,
  Building,
  DollarSign,
  MapPin,
  Clock,
} from 'lucide-react';
import { Lead, Call } from '../../types';

interface HotLeadAlertModalProps {
  lead: Lead;
  call: Call;
  onClose: () => void;
  onScheduleCallback: (lead: Lead) => void;
  onMarkContacted: (leadId: string) => void;
  onViewSummary: (call: Call) => void;
}

export const HotLeadAlertModal: React.FC<HotLeadAlertModalProps> = ({
  lead,
  call,
  onClose,
  onScheduleCallback,
  onMarkContacted,
  onViewSummary,
}) => {
  const [simulatedCallActive, setSimulatedCallActive] = useState(false);
  const [callFinished, setCallFinished] = useState(false);

  const handleSimulateHumanCall = () => {
    setSimulatedCallActive(true);
    setTimeout(() => {
      setSimulatedCallActive(false);
      setCallFinished(true);
    }, 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-[#FDB8BF] rounded-3xl max-w-lg w-full p-6 shadow-2xl text-[#2B0F22] relative overflow-hidden">
        {/* Glowing fire accent banner */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#D4A24C] via-[#E5484D] to-[#991B1B]" />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-[#9A8794] hover:text-[#2B0F22] hover:bg-[#FAF7F9] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Alert Header */}
        <div className="flex items-center gap-3.5 mb-5 mt-1">
          <div className="h-12 w-12 rounded-2xl bg-[#FEECEE] border border-[#FDB8BF] flex items-center justify-center text-[#E5484D] shadow-sm">
            <Flame className="w-7 h-7 text-[#E5484D] animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#FEECEE] text-[#991B1B] border border-[#FDB8BF]">
                SCORE: {call.score}/100
              </span>
              <span className="text-xs text-[#B98A2E] font-bold tracking-wider uppercase">
                Sales Priority Handoff
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-[#2B0F22] tracking-tight mt-0.5 font-serif">
              🔥 HOT LEAD READY FOR SALES
            </h2>
          </div>
        </div>

        {/* Lead Qualification Details */}
        <div className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-2xl p-4 mb-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-[#EDE3EA]">
            <span className="text-[#6B5563] font-medium">Customer Name:</span>
            <span className="font-bold text-[#2B0F22] text-sm">{lead.name}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#6B5563] flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-[#B98A2E]" /> Phone:
            </span>
            <span className="font-mono text-[#2B0F22] font-semibold">{lead.phone}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#6B5563] flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-[#1FA971]" /> Budget Range:
            </span>
            <span className="font-semibold text-[#166534]">
              {call.qualificationData.budgetRange || lead.budget || 'AED 1.8M - 2.5M'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#6B5563] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#4E1A3D]" /> Preferred Location:
            </span>
            <span className="font-semibold text-[#4E1A3D]">
              {call.qualificationData.preferredLocation || lead.location || 'Dubai Marina'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#6B5563] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#D4A24C]" /> Purchase Timeline:
            </span>
            <span className="font-semibold text-[#B98A2E]">
              {call.qualificationData.decisionTimeline || 'Within 1-3 weeks'}
            </span>
          </div>

          {/* 3-line Summary */}
          <div className="pt-2 border-t border-[#EDE3EA]">
            <span className="text-[11px] font-mono text-[#6B5563] block mb-1">AI Call Summary:</span>
            <p className="text-[#2B0F22] italic text-[11px] leading-relaxed bg-white p-3 rounded-xl border border-[#EDE3EA]">
              "{call.summary || 'Actively looking to purchase property for own use and eager to speak with a human broker.'}"
            </p>
          </div>
        </div>

        {/* Handoff Simulation Status */}
        {simulatedCallActive && (
          <div className="mb-4 p-3 rounded-xl bg-[#E8F8F0] border border-[#A6E8C8] text-[#166534] text-xs flex items-center gap-3 animate-pulse">
            <PhoneCall className="w-4 h-4 text-[#1FA971]" />
            <div>
              <p className="font-bold">Bridging Call to Senior Sales Agent...</p>
              <p className="text-[10px] text-[#166534]/80">Connecting agent softphone to {lead.phone}</p>
            </div>
          </div>
        )}

        {callFinished && (
          <div className="mb-4 p-3 rounded-xl bg-[#EEF3FF] border border-[#C8D7FE] text-[#1D4ED8] text-xs flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#1D4ED8]" />
            <span>Sales agent handoff simulated successfully. Lead status updated.</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleSimulateHumanCall}
            disabled={simulatedCallActive}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#E5484D] to-[#D4A24C] hover:opacity-95 text-white text-xs font-bold shadow-md shadow-[#E5484D]/25 transition-all cursor-pointer active:scale-95"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Call Lead (Sales Agent)</span>
          </button>

          <button
            onClick={() => onScheduleCallback(lead)}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-semibold border border-[#EDE3EA] transition-colors cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-[#B98A2E]" />
            <span>Schedule Callback</span>
          </button>

          <button
            onClick={() => onViewSummary(call)}
            className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white hover:bg-[#FAF7F9] text-[#6B5563] text-xs font-medium border border-[#EDE3EA] transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#9A8794]" />
            <span>View Full Transcript</span>
          </button>

          <button
            onClick={() => {
              onMarkContacted(lead.id);
              onClose();
            }}
            className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#E8F8F0] hover:bg-[#d8f3e5] text-[#166534] text-xs font-semibold border border-[#A6E8C8] transition-colors cursor-pointer"
          >
            <CheckCircle className="w-3.5 h-3.5 text-[#1FA971]" />
            <span>Mark Contacted</span>
          </button>
        </div>
      </div>
    </div>
  );
};
