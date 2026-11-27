import React from 'react';
import { DashboardMetrics } from '../../../types';
import { getFunnelData } from '../chartData';
import { TrendingUp, ArrowDown } from 'lucide-react';
import { AnimatedNumber } from '../AnimatedNumber';

interface LeadFunnelChartProps {
  metrics: DashboardMetrics;
  title?: string;
  onSelectStage?: (stageName: string) => void;
}

export const LeadFunnelChart: React.FC<LeadFunnelChartProps> = ({
  metrics,
  title = 'Qualification Conversion Funnel',
  onSelectStage,
}) => {
  const funnel = getFunnelData(metrics);

  return (
    <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
      <div className="flex items-center justify-between mb-3 border-b border-[#EDE3EA] pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA]">
            <TrendingUp className="w-4 h-4 text-[#D4A24C]" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-[#2B0F22] tracking-tight">
              {title}
            </h3>
            <p className="text-xs text-[#6B5563]">Pipeline progression from lead pool to hot sales handoff</p>
          </div>
        </div>
      </div>

      {/* Funnel Stages */}
      <div className="space-y-3.5 py-1">
        {funnel.map((stage, idx) => {
          const widthPct = Math.max(12, stage.percentage);
          const isClickable = Boolean(onSelectStage);

          return (
            <button
              key={stage.name}
              type="button"
              onClick={isClickable ? () => onSelectStage?.(stage.name) : undefined}
              disabled={!isClickable}
              title={isClickable ? `Click to view ${stage.name} records` : undefined}
              className={`w-full text-left space-y-1 rounded-lg px-1 py-0.5 transition-colors ${
                isClickable ? 'cursor-pointer hover:bg-[#FAF7F9]' : 'cursor-default'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#2B0F22] flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-[#FAF2F7] border border-[#EDE3EA] text-[#4E1A3D] flex items-center justify-center text-[10px] font-bold font-mono">
                    {idx + 1}
                  </span>
                  <span>{stage.name}</span>
                </span>
                <span className="font-mono text-[#2B0F22] font-bold">
                  <AnimatedNumber value={stage.count} />{' '}
                  <span className="text-[11px] font-semibold text-[#B98A2E]">
                    ({stage.percentage}%)
                  </span>
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-[#FAF7F9] h-3 rounded-full overflow-hidden border border-[#EDE3EA] p-0.5">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: stage.color,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer Note */}
      <div className="mt-3 pt-3 border-t border-[#EDE3EA] flex items-center justify-between text-[11px] text-[#6B5563]">
        <span>Overall Lead-to-Hot Conversion:</span>
        <span className="font-mono font-bold text-[#1FA971] text-xs">
          {metrics.hotLeadRate}% Qualified
        </span>
      </div>
    </div>
  );
};
