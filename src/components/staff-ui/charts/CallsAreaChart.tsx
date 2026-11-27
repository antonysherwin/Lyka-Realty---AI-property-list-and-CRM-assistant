import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Call } from '../../../types';
import { getCallsTimeSeries } from '../chartData';
import { staffTokens } from '../../../theme/staffTokens';
import { PhoneCall, Calendar } from 'lucide-react';

interface CallsAreaChartProps {
  calls: Call[];
  title?: string;
  onOpenHistory?: () => void;
}

export const CallsAreaChart: React.FC<CallsAreaChartProps> = ({
  calls,
  title = 'Outbound Calling Volume',
  onOpenHistory,
}) => {
  const [range, setRange] = useState<'TODAY' | '7D' | '30D'>('TODAY');

  const data = useMemo(() => {
    return getCallsTimeSeries(calls, range);
  }, [calls, range]);

  const totalCallsInRange = useMemo(() => {
    return data.reduce((acc, p) => acc + p.calls, 0);
  }, [data]);

  return (
    <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
      {/* Chart Header with Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA]">
              <PhoneCall className="w-4 h-4 text-[#4E1A3D]" />
            </div>
            <h3 className="text-sm font-serif font-bold text-[#2B0F22] tracking-tight">
              {title}
            </h3>
          </div>
          <p className="text-xs text-[#6B5563] mt-0.5">
            Real-time call attempts and answered talks over time
          </p>
        </div>

        {/* Range Segmented Controls */}
        <div className="flex items-center p-1 bg-[#FAF7F9] rounded-xl border border-[#EDE3EA] text-xs">
          {(['TODAY', '7D', '30D'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                range === r
                  ? 'bg-gradient-to-r from-[#4E1A3D] to-[#3B1230] text-white shadow-xs font-bold'
                  : 'text-[#6B5563] hover:text-[#2B0F22]'
              }`}
            >
              {r === 'TODAY' ? 'Today' : r === '7D' ? '7 Days' : '30 Days'}
            </button>
          ))}
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="h-56 w-full pt-2">
        {calls.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-[#FAF7F9] rounded-xl border border-dashed border-[#DEC9D7]">
            <Calendar className="w-8 h-8 text-[#9A8794] mb-2" />
            <p className="text-xs font-semibold text-[#2B0F22]">No calls recorded yet</p>
            <p className="text-[11px] text-[#6B5563] mt-0.5">Start queue or run the 60s demo to see live charts</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={staffTokens.gold500} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={staffTokens.gold400} stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="maroonGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={staffTokens.maroon700} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={staffTokens.maroon600} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0E8EE" />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: staffTokens.textMuted }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: staffTokens.textMuted }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-white border border-[#EDE3EA] rounded-xl p-3 shadow-xl text-xs space-y-1">
                        <div className="font-bold text-[#2B0F22] border-b border-[#EDE3EA] pb-1 mb-1">
                          {label}
                        </div>
                        <div className="flex items-center justify-between gap-4 text-[#6B5563]">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#D4A24C]" />
                            Total Calls:
                          </span>
                          <span className="font-mono font-bold text-[#2B0F22]">
                            {payload[0]?.value}
                          </span>
                        </div>
                        {payload[1] && (
                          <div className="flex items-center justify-between gap-4 text-[#6B5563]">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-[#4E1A3D]" />
                              Answered:
                            </span>
                            <span className="font-mono font-bold text-[#2B0F22]">
                              {payload[1]?.value}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="calls"
                name="Total Calls"
                stroke={staffTokens.gold500}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#goldGradient)"
              />
              <Area
                type="monotone"
                dataKey="answered"
                name="Answered"
                stroke={staffTokens.maroon700}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#maroonGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Legend Footer */}
      <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#EDE3EA] text-xs text-[#6B5563]">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onOpenHistory}
            disabled={!onOpenHistory}
            title={onOpenHistory ? 'View all calls in Call History' : undefined}
            className={`flex items-center gap-1.5 rounded-lg transition-colors ${
              onOpenHistory ? 'cursor-pointer hover:text-[#B98A2E]' : 'cursor-default'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#D4A24C]" />
            <span className="font-medium text-[#2B0F22]">Total Dialed</span>
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            disabled={!onOpenHistory}
            title={onOpenHistory ? 'View all calls in Call History' : undefined}
            className={`flex items-center gap-1.5 rounded-lg transition-colors ${
              onOpenHistory ? 'cursor-pointer hover:text-[#B98A2E]' : 'cursor-default'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#4E1A3D]" />
            <span className="font-medium text-[#2B0F22]">Answered Talks</span>
          </button>
        </div>
        {onOpenHistory ? (
          <button
            type="button"
            onClick={onOpenHistory}
            title="View all calls in Call History"
            className="font-mono text-[11px] text-[#B98A2E] hover:text-[#9B7020] font-semibold cursor-pointer transition-colors"
          >
            {totalCallsInRange} calls recorded →
          </button>
        ) : (
          <div className="font-mono text-[11px] text-[#9A8794]">
            {totalCallsInRange} calls recorded
          </div>
        )}
      </div>
    </div>
  );
};
