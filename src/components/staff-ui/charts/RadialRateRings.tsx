import React from 'react';
import { DashboardMetrics } from '../../../types';
import { Sparkles, PhoneCall, CheckCircle2, ShieldCheck } from 'lucide-react';
import { AnimatedNumber } from '../AnimatedNumber';

export type RateMetricKey =
  | 'answerRate'
  | 'qualificationRate'
  | 'hotLeadRate'
  | 'aiDisclosureRate';

interface RadialRateRingsProps {
  metrics: DashboardMetrics;
  title?: string;
  onSelectRate?: (metric: RateMetricKey) => void;
}

interface RingItemProps {
  label: string;
  rate: number;
  color: string;
  icon: React.ReactNode;
  subtitle: string;
  onClick?: () => void;
}

const SingleRing: React.FC<RingItemProps> = ({ label, rate, color, icon, subtitle, onClick }) => {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, rate)) / 100) * circumference;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      title={onClick ? `Click to view ${label} records` : undefined}
      className={`w-full text-left flex items-center gap-3 p-3 rounded-xl bg-[#FAF7F9] border border-[#EDE3EA] transition-colors ${
        onClick ? 'cursor-pointer hover:bg-[#F3E6EE] hover:border-[#DEC9D7]' : 'cursor-default'
      }`}
    >
      {/* SVG Ring */}
      <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 70 70">
          <circle
            cx="35"
            cy="35"
            r={radius}
            stroke="#EDE3EA"
            strokeWidth="5"
            fill="transparent"
          />
          <circle
            cx="35"
            cy="35"
            r={radius}
            stroke={color}
            strokeWidth="5"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-mono font-bold text-xs text-[#2B0F22]">
          <AnimatedNumber value={rate} suffix="%" />
        </div>
      </div>

      {/* Ring Information */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#2B0F22]">
          {icon}
          <span className="truncate">{label}</span>
        </div>
        <p className="text-[11px] text-[#6B5563] mt-0.5 truncate">{subtitle}</p>
      </div>
    </button>
  );
};

export const RadialRateRings: React.FC<RadialRateRingsProps> = ({
  metrics,
  title = 'Efficiency & Performance Rates',
  onSelectRate,
}) => {
  return (
    <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
      <div className="flex items-center justify-between mb-3 border-b border-[#EDE3EA] pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA]">
            <Sparkles className="w-4 h-4 text-[#D4A24C]" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-[#2B0F22] tracking-tight">
              {title}
            </h3>
            <p className="text-xs text-[#6B5563]">Core conversion and voice compliance benchmarks</p>
          </div>
        </div>
      </div>

      {/* Grid of 4 radial rings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SingleRing
          label="Answer Rate"
          rate={metrics.answerRate}
          color="#D4A24C"
          icon={<PhoneCall className="w-3.5 h-3.5 text-[#B98A2E]" />}
          subtitle={`${metrics.callsAnswered} of ${metrics.callsAttempted} answered`}
          onClick={onSelectRate ? () => onSelectRate('answerRate') : undefined}
        />

        <SingleRing
          label="Qualification Rate"
          rate={metrics.qualificationRate}
          color="#1FA971"
          icon={<CheckCircle2 className="w-3.5 h-3.5 text-[#1FA971]" />}
          subtitle={`${metrics.qualifiedLeads} qualified buyers`}
          onClick={onSelectRate ? () => onSelectRate('qualificationRate') : undefined}
        />

        <SingleRing
          label="Hot Lead Ratio"
          rate={metrics.hotLeadRate}
          color="#E5484D"
          icon={<Sparkles className="w-3.5 h-3.5 text-[#E5484D]" />}
          subtitle={`${metrics.hotLeads} senior broker ready`}
          onClick={onSelectRate ? () => onSelectRate('hotLeadRate') : undefined}
        />

        <SingleRing
          label="AI Disclosure Rate"
          rate={100}
          color="#4E1A3D"
          icon={<ShieldCheck className="w-3.5 h-3.5 text-[#4E1A3D]" />}
          subtitle="100% voice compliance"
          onClick={onSelectRate ? () => onSelectRate('aiDisclosureRate') : undefined}
        />
      </div>
    </div>
  );
};
