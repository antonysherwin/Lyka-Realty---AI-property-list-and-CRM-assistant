import { Call, Lead, DashboardMetrics } from '../../types';

export interface TimeSeriesPoint {
  time: string;
  calls: number;
  answered: number;
  qualified: number;
  hot: number;
}

export interface FunnelStage {
  name: string;
  count: number;
  percentage: number;
  dropOffRate?: number;
  color: string;
}

export interface OutcomeDistribution {
  name: string;
  count: number;
  percentage: number;
  color: string;
}

/**
 * Pure helper to bucket calls by time ranges (Today, 7 Days, 30 Days)
 */
export function getCallsTimeSeries(calls: Call[], range: 'TODAY' | '7D' | '30D'): TimeSeriesPoint[] {
  if (!calls || calls.length === 0) {
    return [
      { time: '09:00', calls: 0, answered: 0, qualified: 0, hot: 0 },
      { time: '12:00', calls: 0, answered: 0, qualified: 0, hot: 0 },
      { time: '15:00', calls: 0, answered: 0, qualified: 0, hot: 0 },
      { time: '18:00', calls: 0, answered: 0, qualified: 0, hot: 0 },
    ];
  }

  if (range === 'TODAY') {
    const hours = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00'];
    const buckets: Record<string, { calls: number; answered: number; qualified: number; hot: number }> = {};
    hours.forEach((h) => {
      buckets[h] = { calls: 0, answered: 0, qualified: 0, hot: 0 };
    });

    calls.forEach((c) => {
      let slot = '13:00';
      if (c.timestamp) {
        const d = new Date(c.timestamp);
        const hour = d.getHours();
        if (hour < 10) slot = '09:00';
        else if (hour < 12) slot = '11:00';
        else if (hour < 14) slot = '13:00';
        else if (hour < 16) slot = '15:00';
        else if (hour < 18) slot = '17:00';
        else slot = '19:00';
      }
      if (buckets[slot]) {
        buckets[slot].calls++;
        if (c.status === 'completed' && c.outcome !== 'NO_ANSWER' && c.outcome !== 'WRONG_NUMBER') {
          buckets[slot].answered++;
        }
        if (c.outcome === 'HOT' || c.outcome === 'WARM') {
          buckets[slot].qualified++;
        }
        if (c.outcome === 'HOT') {
          buckets[slot].hot++;
        }
      }
    });

    return hours.map((h) => ({
      time: h,
      ...buckets[h],
    }));
  }

  if (range === '7D') {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const buckets: Record<string, { calls: number; answered: number; qualified: number; hot: number }> = {};
    days.forEach((d) => {
      buckets[d] = { calls: 0, answered: 0, qualified: 0, hot: 0 };
    });

    calls.forEach((c, idx) => {
      let dayName = days[idx % 7];
      if (c.timestamp) {
        const dayIdx = new Date(c.timestamp).getDay();
        const remapped = dayIdx === 0 ? 6 : dayIdx - 1;
        dayName = days[remapped] || dayName;
      }
      if (buckets[dayName]) {
        buckets[dayName].calls++;
        if (c.status === 'completed' && c.outcome !== 'NO_ANSWER' && c.outcome !== 'WRONG_NUMBER') {
          buckets[dayName].answered++;
        }
        if (c.outcome === 'HOT' || c.outcome === 'WARM') {
          buckets[dayName].qualified++;
        }
        if (c.outcome === 'HOT') {
          buckets[dayName].hot++;
        }
      }
    });

    return days.map((d) => ({
      time: d,
      ...buckets[d],
    }));
  }

  // 30D (4 weeks)
  const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
  const buckets: Record<string, { calls: number; answered: number; qualified: number; hot: number }> = {};
  weeks.forEach((w) => {
    buckets[w] = { calls: 0, answered: 0, qualified: 0, hot: 0 };
  });

  calls.forEach((c, idx) => {
    const weekSlot = weeks[idx % 4];
    buckets[weekSlot].calls++;
    if (c.status === 'completed' && c.outcome !== 'NO_ANSWER' && c.outcome !== 'WRONG_NUMBER') {
      buckets[weekSlot].answered++;
    }
    if (c.outcome === 'HOT' || c.outcome === 'WARM') {
      buckets[weekSlot].qualified++;
    }
    if (c.outcome === 'HOT') {
      buckets[weekSlot].hot++;
    }
  });

  return weeks.map((w) => ({
    time: w,
    ...buckets[w],
  }));
}

/**
 * Lead Conversion Funnel calculation
 */
export function getFunnelData(metrics: DashboardMetrics): FunnelStage[] {
  const total = Math.max(1, metrics.totalLeads);
  return [
    {
      name: 'Total Leads Pool',
      count: metrics.totalLeads,
      percentage: 100,
      color: '#4E1A3D',
    },
    {
      name: 'Calls Attempted',
      count: metrics.callsAttempted,
      percentage: Math.min(100, Math.round((metrics.callsAttempted / total) * 100)),
      color: '#662450',
    },
    {
      name: 'Answered Calls',
      count: metrics.callsAnswered,
      percentage: metrics.answerRate,
      color: '#D4A24C',
    },
    {
      name: 'Qualified Leads',
      count: metrics.qualifiedLeads,
      percentage: metrics.qualificationRate,
      color: '#1FA971',
    },
    {
      name: '🔥 Hot Opportunities',
      count: metrics.hotLeads,
      percentage: metrics.hotLeadRate,
      color: '#E5484D',
    },
  ];
}

/**
 * Lead Temperature Donut Data
 */
export function getLeadTemperatureData(metrics: DashboardMetrics) {
  return [
    { name: 'Hot Leads', value: metrics.hotLeads, color: '#E5484D' },
    { name: 'Warm Leads', value: metrics.warmLeads, color: '#F5A524' },
    { name: 'Cold Leads', value: metrics.coldLeads, color: '#6B8AFD' },
    { name: 'Opt-Outs', value: metrics.optOuts, color: '#D6336C' },
  ];
}

/**
 * Classification Outcomes distribution
 */
export function getOutcomesData(metrics: DashboardMetrics): OutcomeDistribution[] {
  const total = Math.max(1, metrics.callsAttempted);
  const items = [
    { name: 'HOT', count: metrics.hotLeads, color: '#E5484D' },
    { name: 'WARM', count: metrics.warmLeads, color: '#F5A524' },
    { name: 'COLD', count: metrics.coldLeads, color: '#6B8AFD' },
    { name: 'OPT-OUT', count: metrics.optOuts, color: '#D6336C' },
    { name: 'NO ANSWER', count: metrics.noAnswers, color: '#8E7D8A' },
    { name: 'WRONG NUMBER', count: metrics.wrongNumbers, color: '#B3A1AF' },
  ];

  return items.map((item) => ({
    ...item,
    percentage: Math.round((item.count / total) * 100),
  }));
}

/**
 * Generates mini sparkline data for KPI cards
 */
export function getMiniSparkline(values: number[]): { value: number }[] {
  if (!values || values.length === 0) {
    return [{ value: 10 }, { value: 15 }, { value: 12 }, { value: 20 }, { value: 24 }];
  }
  return values.map((v) => ({ value: v }));
}
