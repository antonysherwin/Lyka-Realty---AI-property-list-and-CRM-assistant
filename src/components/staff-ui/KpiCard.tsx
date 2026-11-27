import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { AnimatedNumber } from './AnimatedNumber';
import { ResponsiveContainer, LineChart, Line } from 'recharts';

interface KpiCardProps {
  title: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  subtitle?: string;
  trend?: {
    value: number;
    isPositive?: boolean;
    label?: string;
  };
  sparklineData?: { value: number }[];
  icon: LucideIcon;
  variant?: 'white' | 'maroon' | 'hot' | 'gold';
  onClick?: () => void;
  titleTooltip?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  subtitle,
  trend,
  sparklineData,
  icon: Icon,
  variant = 'hot',
  onClick,
  titleTooltip,
}) => {
  const isClickable = Boolean(onClick);

  // Styling variants
  const getContainerStyles = () => {
    switch (variant) {
      case 'maroon':
        return 'bg-gradient-to-br from-[#3B1230] to-[#2E0D25] text-white border-white/10 shadow-lg shadow-[#2E0D25]/20';
      case 'hot':
        return 'bg-gradient-to-br from-[#4E142D] to-[#3B1230] text-white border-[#FDB8BF]/40 shadow-lg shadow-[#E5484D]/15';
      case 'gold':
        return 'bg-gradient-to-br from-[#FBF3E0] to-[#FFFFFF] text-[#2B0F22] border-[#E6C27A]/60 shadow-md';
      default:
        return 'bg-white text-[#2B0F22] border-[#EDE3EA] hover:border-[#DEC9D7] shadow-sm';
    }
  };

  const getIconStyles = () => {
    switch (variant) {
      case 'maroon':
        return 'bg-white/10 text-[#E6C27A] border border-white/10';
      case 'hot':
        return 'bg-white/15 text-[#FB7185] border border-[#FB7185]/40 animate-pulse';
      case 'gold':
        return 'bg-[#FBF3E0] text-[#B98A2E] border border-[#E6C27A]/40';
      default:
        return 'bg-[#FAF7F9] text-[#4E1A3D] border border-[#EDE3EA]';
    }
  };

  const getSparklineColor = () => {
    switch (variant) {
      case 'maroon':
      case 'gold':
        return '#D4A24C';
      case 'hot':
        return '#FB7185';
      default:
        return '#662450';
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!isClickable}
      title={titleTooltip || title}
      className={`w-full p-4 rounded-2xl border text-left flex flex-col justify-between transition-all duration-200 relative overflow-hidden group select-none ${getContainerStyles()} ${
        variant === 'hot' ? 'staff-glass-kpi' : ''
      } ${
        isClickable ? 'cursor-pointer hover:-translate-y-1 hover:shadow-md active:translate-y-0' : 'cursor-default'
      }`}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between w-full mb-2">
        <span
          className={`text-xs font-semibold tracking-tight ${
            variant === 'maroon' || variant === 'hot' ? 'text-[#F3E6EE]/80' : 'text-[#6B5563]'
          }`}
        >
          {title}
        </span>
        <div className={`p-1.5 rounded-xl ${getIconStyles()} transition-transform group-hover:scale-105`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Main Metric Value */}
      <div className="flex items-baseline gap-2 mt-1">
        <div
          className={`text-2xl lg:text-3xl font-extrabold tracking-tight font-sans ${
            variant === 'maroon' || variant === 'hot' ? 'text-white' : 'text-[#2B0F22]'
          }`}
        >
          <AnimatedNumber value={value} prefix={prefix} suffix={suffix} decimals={decimals} />
        </div>

        {trend && (
          <div
            className={`flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${
              trend.isPositive
                ? 'bg-[#E8F8F0] text-[#166534] border-[#A6E8C8]'
                : 'bg-[#FEECEE] text-[#991B1B] border-[#FDB8BF]'
            }`}
          >
            {trend.isPositive ? (
              <TrendingUp className="w-2.5 h-2.5 mr-0.5" />
            ) : (
              <TrendingDown className="w-2.5 h-2.5 mr-0.5" />
            )}
            <span>{trend.value}%</span>
          </div>
        )}
      </div>

      {/* Bottom Subtitle / Sparkline */}
      <div className={`mt-3 flex items-center justify-between w-full pt-1.5 border-t ${variant === 'hot' || variant === 'maroon' ? 'border-white/10' : 'border-black/5 dark:border-white/5'}`}>
        <span
          className={`text-[11px] truncate ${
            variant === 'maroon' || variant === 'hot' ? 'text-[#F3E6EE]/70 font-medium' : 'text-[#9A8794]'
          }`}
        >
          {subtitle || 'Updated live'}
        </span>

        {sparklineData && sparklineData.length > 1 && (
          <div className="w-16 h-5 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparklineData}>
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={getSparklineColor()}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </button>
  );
};
