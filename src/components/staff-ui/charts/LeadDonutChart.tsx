import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { DashboardMetrics } from '../../../types';
import { getLeadTemperatureData } from '../chartData';
import { AnimatedNumber } from '../AnimatedNumber';
import { Flame } from 'lucide-react';

interface LeadDonutChartProps {
  metrics: DashboardMetrics;
  title?: string;
  activeFilter?: string;
  onSelectCategory?: (filter: string) => void;
}

const FILTER_BY_NAME: Record<string, string> = {
  'Hot Leads': 'HOT',
  'Warm Leads': 'WARM',
  'Cold Leads': 'COLD',
  'Opt-Outs': 'OPT_OUT',
};

export const LeadDonutChart: React.FC<LeadDonutChartProps> = ({
  metrics,
  title = 'Lead Temperature',
  activeFilter,
  onSelectCategory,
}) => {
  const data = getLeadTemperatureData(metrics);
  const total = data.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA]">
            <Flame className="w-4 h-4 text-[#E5484D]" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-[#2B0F22] tracking-tight">
              {title}
            </h3>
            <p className="text-xs text-[#6B5563]">
              {onSelectCategory ? 'Click a segment or legend to view filtered calls' : 'Classification breakdown by priority'}
            </p>
          </div>
        </div>
      </div>

      {/* Donut Container with Centered Total Metric */}
      <div className="relative h-48 w-full flex items-center justify-center">
        {total === 0 ? (
          <div className="text-xs text-[#9A8794]">No classified leads yet</div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={78}
                  paddingAngle={3}
                  dataKey="value"
                  isAnimationActive={true}
                >
                  {data.map((entry, index) => {
                    const filter = FILTER_BY_NAME[entry.name];
                    const isSelected = Boolean(activeFilter && filter === activeFilter);
                    const isClickable = Boolean(onSelectCategory);

                    return (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.color}
                        stroke={isSelected ? '#B98A2E' : '#FFFFFF'}
                        strokeWidth={isSelected ? 3 : 2}
                        onClick={isClickable ? () => onSelectCategory?.(filter) : undefined}
                        style={isClickable ? { cursor: 'pointer' } : undefined}
                      />
                    );
                  })}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0];
                      const pct = total > 0 ? Math.round(((item.value as number) / total) * 100) : 0;
                      return (
                        <div className="bg-white border border-[#EDE3EA] rounded-xl px-3 py-2 shadow-xl text-xs">
                          <span className="font-semibold text-[#2B0F22]">{item.name}: </span>
                          <span className="font-bold font-mono text-[#D4A24C]">{item.value}</span>
                          <span className="text-[#9A8794] ml-1">({pct}%)</span>
                          {onSelectCategory && (
                            <div className="text-[10px] text-[#B98A2E] font-semibold mt-1">
                              Click to view in Call History
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Centered Total Overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-[#2B0F22] tracking-tight">
                <AnimatedNumber value={total} />
              </span>
              <span className="text-[10px] font-semibold text-[#9A8794] uppercase tracking-wider">
                Total Leads
              </span>
            </div>
          </>
        )}
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EDE3EA] text-xs">
        {data.map((item) => {
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          const filter = FILTER_BY_NAME[item.name];
          const isSelected = Boolean(activeFilter && filter === activeFilter);
          const isClickable = Boolean(onSelectCategory);

          const content = (
            <>
              <span className="flex items-center gap-1.5 text-[#6B5563] text-[11px] font-medium">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="truncate">{item.name}</span>
              </span>
              <span className="font-mono font-bold text-[#2B0F22] text-xs ml-1">
                {item.value} <span className="text-[10px] text-[#9A8794] font-normal">({pct}%)</span>
              </span>
            </>
          );

          if (isClickable) {
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => onSelectCategory?.(filter)}
                title={`Click to view ${filter.replace('_', ' ')} calls in Call History`}
                className={`flex items-center justify-between p-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#FBF3E0] border-[#E6C27A]'
                    : 'bg-[#FAF7F9] border-transparent hover:bg-[#F3E6EE] hover:border-[#DEC9D7]'
                }`}
              >
                {content}
              </button>
            );
          }

          return (
            <div
              key={item.name}
              className="flex items-center justify-between p-1.5 rounded-lg bg-[#FAF7F9] border border-transparent"
            >
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
};
