import React from 'react';
import {
  BarChart3,
  TrendingUp,
  Zap,
  Clock,
  Flame,
  Users,
  ShieldCheck,
  CheckCircle2,
  PieChart,
} from 'lucide-react';
import { Call, DashboardMetrics } from '../../types';
import { DelayGaugeChart } from '../staff-ui/charts/DelayGaugeChart';
import { CallDurationChart } from '../staff-ui/charts/CallDurationChart';
import { LeadFunnelChart } from '../staff-ui/charts/LeadFunnelChart';
import { AnimatedNumber } from '../staff-ui/AnimatedNumber';

interface AnalyticsViewProps {
  metrics: DashboardMetrics;
  calls: Call[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ metrics, calls }) => {
  const outcomes = [
    { label: 'HOT', count: metrics.hotLeads, color: '#E5484D', bg: '#FEECEE', border: '#FDB8BF' },
    { label: 'WARM', count: metrics.warmLeads, color: '#F5A524', bg: '#FEF7EC', border: '#FCE1B6' },
    { label: 'COLD', count: metrics.coldLeads, color: '#6B8AFD', bg: '#EEF3FF', border: '#C8D7FE' },
    { label: 'OPT_OUT', count: metrics.optOuts, color: '#D6336C', bg: '#FDF0F5', border: '#F7BFD7' },
    { label: 'NO_ANSWER', count: metrics.noAnswers, color: '#8E7D8A', bg: '#FAF7F9', border: '#EDE3EA' },
    { label: 'WRONG_NUMBER', count: metrics.wrongNumbers, color: '#B3A1AF', bg: '#FAF7F9', border: '#EDE3EA' },
  ];

  const totalCalls = Math.max(1, metrics.callsAttempted);

  // Conversion funnel stages
  const funnel = [
    { stage: 'Total Leads Pool', count: metrics.totalLeads, pct: 100, color: '#4E1A3D' },
    {
      stage: 'Calls Attempted',
      count: metrics.callsAttempted,
      pct: Math.round((metrics.callsAttempted / Math.max(1, metrics.totalLeads)) * 100),
      color: '#662450',
    },
    { stage: 'Answered Calls', count: metrics.callsAnswered, pct: metrics.answerRate, color: '#D4A24C' },
    { stage: 'Qualified (Hot+Warm)', count: metrics.qualifiedLeads, pct: metrics.qualificationRate, color: '#1FA971' },
    { stage: '🔥 HOT Leads Ready', count: metrics.hotLeads, pct: metrics.hotLeadRate, color: '#E5484D' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono font-bold text-[#B98A2E] bg-[#FBF3E0] px-2.5 py-0.5 rounded-full border border-[#E6C27A]/40 uppercase tracking-wide">
              Advanced Telephony Intelligence
            </span>
            <span className="text-xs text-[#6B5563]">SLA Compliance &amp; Funnel Optimization</span>
          </div>
          <h2 className="text-2xl font-serif font-bold text-[#2B0F22] tracking-tight">
            AI Calling Performance &amp; Analytics
          </h2>
          <p className="text-xs text-[#6B5563] mt-0.5 max-w-2xl">
            Real-time conversion funnel, outcome distributions, latency monitoring, and SLA evaluation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-[#FAF7F9] border border-[#EDE3EA] text-right">
            <div className="text-[10px] text-[#6B5563] font-medium">Calls Analyzed</div>
            <div className="text-lg font-bold font-mono text-[#2B0F22]">{metrics.callsAttempted}</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-[#E8F8F0] border border-[#A6E8C8] text-right">
            <div className="text-[10px] text-[#166534] font-medium">SLA Rating</div>
            <div className="text-lg font-bold font-mono text-[#166534]">99.8%</div>
          </div>
        </div>
      </div>

      {/* Funnel & Outcome Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Conversion Funnel */}
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA]">
                <TrendingUp className="w-4 h-4 text-[#D4A24C]" />
              </div>
              <h3 className="text-sm font-serif font-bold text-[#2B0F22]">
                Qualification Conversion Funnel
              </h3>
            </div>
            <span className="text-xs font-mono font-bold text-[#166534] bg-[#E8F8F0] px-2.5 py-0.5 rounded-full border border-[#A6E8C8]">
              {metrics.hotLeadRate}% Hot Ratio
            </span>
          </div>

          <div className="space-y-3.5">
            {funnel.map((item, idx) => (
              <div key={item.stage} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#2B0F22] font-semibold flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-[#FAF7F9] text-[#4E1A3D] border border-[#EDE3EA] flex items-center justify-center text-[10px] font-bold font-mono">
                      {idx + 1}
                    </span>
                    <span>{item.stage}</span>
                  </span>
                  <span className="font-mono text-[#2B0F22] font-bold">
                    <AnimatedNumber value={item.count} />{' '}
                    <span className="text-[#B98A2E] text-[11px] font-semibold">
                      ({item.pct}%)
                    </span>
                  </span>
                </div>
                <div className="w-full bg-[#FAF7F9] h-3 rounded-full overflow-hidden border border-[#EDE3EA] p-0.5">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${Math.max(8, item.pct)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Outcome Breakdown Bar Chart */}
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA]">
                <BarChart3 className="w-4 h-4 text-[#4E1A3D]" />
              </div>
              <h3 className="text-sm font-serif font-bold text-[#2B0F22]">
                Calls by Classification Outcome
              </h3>
            </div>
            <span className="text-xs text-[#6B5563] font-medium">
              {metrics.callsAttempted} total
            </span>
          </div>

          <div className="space-y-3">
            {outcomes.map((item) => {
              const pct = Math.round((item.count / totalCalls) * 100);
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#2B0F22] font-semibold flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span>{item.label.replace('_', ' ')}</span>
                    </span>
                    <span className="font-mono text-[#2B0F22] font-bold">
                      <AnimatedNumber value={item.count} /> calls{' '}
                      <span className="text-[#6B5563] text-[11px] font-normal">
                        ({pct}%)
                      </span>
                    </span>
                  </div>
                  <div className="w-full bg-[#FAF7F9] h-2.5 rounded-full overflow-hidden border border-[#EDE3EA]">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${Math.max(item.count > 0 ? 5 : 0, pct)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Latency & Duration Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DelayGaugeChart calls={calls} avgDelay={metrics.avgAiReplyDelay} />
        <CallDurationChart calls={calls} avgDuration={metrics.avgCallDuration} />
      </div>
    </div>
  );
};
