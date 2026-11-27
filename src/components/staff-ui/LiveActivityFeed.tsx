import React from 'react';
import { Call } from '../../types';
import { Radio, PhoneCall, Flame, CheckCircle, Clock, ArrowRight } from 'lucide-react';

interface LiveActivityFeedProps {
  calls: Call[];
  onViewCall: (call: Call) => void;
  onOpenHistory?: () => void;
}

export const LiveActivityFeed: React.FC<LiveActivityFeedProps> = ({
  calls,
  onViewCall,
  onOpenHistory,
}) => {
  const recentActivities = calls.slice(0, 6);

  const getOutcomeBadge = (outcome?: string) => {
    switch (outcome) {
      case 'HOT':
        return (
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#FEECEE] text-[#991B1B] border border-[#FDB8BF]">
            🔥 HOT
          </span>
        );
      case 'WARM':
        return (
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#FEF7EC] text-[#92400E] border border-[#FCE1B6]">
            WARM
          </span>
        );
      case 'COLD':
        return (
          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#EEF3FF] text-[#1D4ED8] border border-[#C8D7FE]">
            COLD
          </span>
        );
      case 'OPT_OUT':
        return (
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#FDF0F5] text-[#9D174D] border border-[#F7BFD7]">
            OPT-OUT
          </span>
        );
      default:
        return (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#FAF7F9] text-[#6B5563] border border-[#EDE3EA]">
            {outcome?.replace('_', ' ') || 'DIALED'}
          </span>
        );
    }
  };

  return (
    <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="relative flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 live-pulse-dot" />
            <span className="absolute w-4 h-4 rounded-full bg-emerald-400/30 animate-ping pointer-events-none" />
          </div>
          <h3 className="text-sm font-serif font-bold text-[#2B0F22] tracking-tight">
            Live Outbound Stream
          </h3>
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#E8F8F0] text-[#166534] border border-[#A6E8C8]">
            STREAM ACTIVE
          </span>
        </div>

        {onOpenHistory && (
          <button
            onClick={onOpenHistory}
            className="text-xs font-semibold text-[#B98A2E] hover:text-[#9B7020] flex items-center gap-1 cursor-pointer"
          >
            <span>All Logs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Activity rows */}
      <div className="space-y-2.5 overflow-hidden">
        {recentActivities.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#9A8794]">
            No live activity recorded yet.
          </div>
        ) : (
          recentActivities.map((call, idx) => (
            <div
              key={call.callId || idx}
              onClick={() => onViewCall(call)}
              className="p-3 rounded-xl bg-[#FAF7F9] hover:bg-[#F6EFF4] border border-[#EDE3EA] hover:border-[#DEC9D7] flex items-center justify-between text-xs transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-white border border-[#EDE3EA] flex items-center justify-center text-[#4E1A3D] font-bold shrink-0">
                  <PhoneCall className="w-3.5 h-3.5 text-[#4E1A3D]" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-[#2B0F22] truncate flex items-center gap-2">
                    <span className="truncate">{call.leadName}</span>
                    <span className="text-[11px] font-mono text-[#6B5563] font-normal hidden sm:inline">
                      {call.leadPhone}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#9A8794] flex items-center gap-2 mt-0.5">
                    <Clock className="w-3 h-3" />
                    <span>{call.durationSeconds || 45}s talk</span>
                    <span>•</span>
                    <span className="truncate">{call.qualificationData?.preferredLocation || 'Dubai'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {getOutcomeBadge(call.outcome)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
