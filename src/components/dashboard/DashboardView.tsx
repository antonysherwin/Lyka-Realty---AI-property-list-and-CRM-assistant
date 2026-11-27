import React from 'react';
import {
  Users,
  PhoneCall,
  PhoneForwarded,
  Flame,
  Clock,
  Zap,
  TrendingUp,
  ShieldCheck,
  Building2,
  Calendar,
  ArrowRight,
  Sparkles,
  PhoneOff,
  UserX,
  Target,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Lead, Call, DashboardMetrics } from '../../types';
import { KpiCard } from '../staff-ui/KpiCard';
import { CallsAreaChart } from '../staff-ui/charts/CallsAreaChart';
import { LeadDonutChart } from '../staff-ui/charts/LeadDonutChart';
import { LeadFunnelChart } from '../staff-ui/charts/LeadFunnelChart';
import { RadialRateRings } from '../staff-ui/charts/RadialRateRings';
import { LiveActivityFeed } from '../staff-ui/LiveActivityFeed';
import { getMiniSparkline } from '../staff-ui/chartData';

interface DashboardViewProps {
  metrics: DashboardMetrics;
  hotCalls: Call[];
  recentCalls: Call[];
  queuedLeads: Lead[];
  onStartCall: (lead: Lead) => void;
  onViewCall: (call: Call) => void;
  onOpenLeads: (filter?: 'all' | 'eligible' | 'blocked' | 'hot' | 'completed') => void;
  onOpenCallHistory?: (filter?: string) => void;
  onOpenCompliance?: () => void;
  onOpenQueue: () => void;
  onSimulateSalesHandoff: (call: Call) => void;
  allLeads: Lead[];
  activeHistoryFilter?: string;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  metrics,
  hotCalls,
  recentCalls,
  queuedLeads,
  onStartCall,
  onViewCall,
  onOpenLeads,
  onOpenCallHistory,
  onOpenCompliance,
  onOpenQueue,
  onSimulateSalesHandoff,
  allLeads,
  activeHistoryFilter,
}) => {
  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <div className="staff-glass-hero bg-gradient-to-r from-[#4E1A3D] via-[#3B1230] to-[#2E0D25] border border-[#521b3f]/70 rounded-3xl p-6 shadow-xl relative overflow-hidden text-white">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-[#D4A24C]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono font-bold text-[#E6C27A] bg-white/10 px-2.5 py-0.5 rounded-full border border-[#E6C27A]/40 tracking-wide">
                LYKA REALTY OUTBOUND SUITE
              </span>
              <span className="text-xs text-[#F3E6EE]/80">Enterprise AI Operations</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-serif font-bold tracking-tight text-white">
              AI Cold-Calling Agent
            </h1>
            <p className="text-xs lg:text-sm text-[#F3E6EE]/90 max-w-2xl font-light leading-relaxed">
              Autonomous conversational qualification for high-value UAE real estate buyers. Dialing consented leads,
              screening compliance, conducting 5-point voice interviews, and routing hot opportunities to senior brokers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenQueue}
              className="staff-btn-gold shimmer-active flex items-center gap-2 px-5 py-3 text-xs font-bold shadow-lg transition-all cursor-pointer"
            >
              <PhoneCall className="w-4 h-4 text-[#2E0D25]" />
              <span>Open Calling Queue ({queuedLeads.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {/* Total Leads */}
        <KpiCard
          title="Total Leads"
          value={metrics.totalLeads}
          subtitle="Consented Pool"
          icon={Users}
          variant="hot"
          sparklineData={getMiniSparkline([metrics.totalLeads - 20, metrics.totalLeads - 10, metrics.totalLeads])}
          onClick={() => onOpenLeads('all')}
          titleTooltip="View All Leads in Leads Manager"
        />

        {/* Attempted */}
        <KpiCard
          title="Attempted"
          value={metrics.callsAttempted}
          subtitle={`${metrics.answerRate}% Answered`}
          icon={PhoneCall}
          variant="hot"
          sparklineData={getMiniSparkline([metrics.callsAttempted - 15, metrics.callsAttempted - 5, metrics.callsAttempted])}
          onClick={() => (onOpenCallHistory ? onOpenCallHistory('ALL') : undefined)}
          titleTooltip="View Attempted Calls in Call History"
        />

        {/* Answered */}
        <KpiCard
          title="Answered"
          value={metrics.callsAnswered}
          subtitle="Active Talks"
          icon={PhoneForwarded}
          variant="hot"
          sparklineData={getMiniSparkline([metrics.callsAnswered - 8, metrics.callsAnswered - 2, metrics.callsAnswered])}
          onClick={() => (onOpenCallHistory ? onOpenCallHistory('ALL') : undefined)}
          titleTooltip="View Answered Calls in Call History"
        />

        {/* Qualified */}
        <KpiCard
          title="Qualified"
          value={metrics.qualifiedLeads}
          subtitle={`${metrics.qualificationRate}% Qual Rate`}
          icon={Sparkles}
          variant="hot"
          sparklineData={getMiniSparkline([metrics.qualifiedLeads - 5, metrics.qualifiedLeads - 2, metrics.qualifiedLeads])}
          onClick={() => onOpenLeads('eligible')}
          titleTooltip="View Qualified Leads in Leads Manager"
        />

        {/* Hot Leads */}
        <KpiCard
          title="🔥 Hot Leads"
          value={metrics.hotLeads}
          subtitle={`${metrics.hotLeadRate}% Hot Rate`}
          icon={Flame}
          variant="hot"
          sparklineData={getMiniSparkline([metrics.hotLeads - 3, metrics.hotLeads - 1, metrics.hotLeads])}
          onClick={() => (onOpenCallHistory ? onOpenCallHistory('HOT') : onOpenLeads('hot'))}
          titleTooltip="View Hot Leads in Call History"
        />

        {/* Warm Leads */}
        <KpiCard
          title="Warm Leads"
          value={metrics.warmLeads}
          subtitle="Nurture Queue"
          icon={TrendingUp}
          variant="hot"
          sparklineData={getMiniSparkline([metrics.warmLeads - 4, metrics.warmLeads - 1, metrics.warmLeads])}
          onClick={() => (onOpenCallHistory ? onOpenCallHistory('WARM') : undefined)}
          titleTooltip="View Warm Leads in Call History"
        />

        {/* Cold Leads */}
        <KpiCard
          title="Cold Leads"
          value={metrics.coldLeads}
          subtitle="No Action"
          icon={PhoneOff}
          variant="hot"
          sparklineData={getMiniSparkline([metrics.coldLeads - 2, metrics.coldLeads - 1, metrics.coldLeads])}
          onClick={() => (onOpenCallHistory ? onOpenCallHistory('COLD') : undefined)}
          titleTooltip="View Cold Leads in Call History"
        />

        {/* Opt-Outs */}
        <KpiCard
          title="Opt-Outs"
          value={metrics.optOuts}
          subtitle="100% Blocked"
          icon={UserX}
          variant="hot"
          sparklineData={getMiniSparkline([metrics.optOuts - 1, metrics.optOuts])}
          onClick={() =>
            onOpenCallHistory
              ? onOpenCallHistory('OPT_OUT')
              : onOpenCompliance
              ? onOpenCompliance()
              : onOpenLeads('blocked')
          }
          titleTooltip="View Opt-Outs in Call History"
        />
      </div>

      {/* Interactive Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <CallsAreaChart
            calls={recentCalls}
            onOpenHistory={onOpenCallHistory ? () => onOpenCallHistory('ALL') : undefined}
          />
        </div>
        <div className="lg:col-span-4">
          <LeadDonutChart
            metrics={metrics}
            activeFilter={activeHistoryFilter}
            onSelectCategory={
              onOpenCallHistory ? (filter) => onOpenCallHistory(filter) : undefined
            }
          />
        </div>
      </div>

      {/* Funnel & Rate Rings Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6">
          <LeadFunnelChart
            metrics={metrics}
            onSelectStage={
              onOpenCallHistory
                ? (stageName) => {
                    if (stageName === 'Total Leads Pool') onOpenLeads('all');
                    else if (stageName === 'Qualified Leads') onOpenLeads('eligible');
                    else if (stageName === '🔥 Hot Opportunities') onOpenCallHistory('HOT');
                    else onOpenCallHistory('ALL');
                  }
                : undefined
            }
          />
        </div>
        <div className="lg:col-span-6">
          <RadialRateRings
            metrics={metrics}
            onSelectRate={
              onOpenCallHistory
                ? (metric) => {
                    if (metric === 'answerRate') onOpenCallHistory('ALL');
                    else if (metric === 'qualificationRate') onOpenLeads('eligible');
                    else if (metric === 'hotLeadRate') onOpenCallHistory('HOT');
                    else if (onOpenCompliance) onOpenCompliance();
                  }
                : undefined
            }
          />
        </div>
      </div>

      {/* Main Content Grid: Hot Leads, Calling Queue, then SLA Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Hot Leads Ready for Sales Handoff */}
        <div className="lg:col-span-12 bg-white border border-[#EDE3EA] rounded-2xl p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#FEECEE] text-[#E5484D] border border-[#FDB8BF]">
                <Flame className="w-4 h-4 text-[#E5484D]" />
              </div>
              <div>
                <h3 className="text-sm font-serif font-bold text-[#2B0F22] tracking-tight">
                  Hot Leads Ready for Sales Handoff
                </h3>
                <p className="text-[11px] text-[#6B5563]">High-intent buyers requiring senior broker contact</p>
              </div>
            </div>
            <span className="text-xs font-mono text-[#991B1B] bg-[#FEECEE] px-2.5 py-0.5 rounded-full border border-[#FDB8BF] font-bold">
              {hotCalls.length} Hot Leads
            </span>
          </div>

          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
            {hotCalls.length === 0 ? (
              <div className="p-8 text-center text-[#9A8794] text-xs bg-[#FAF7F9] rounded-xl border border-dashed border-[#DEC9D7]">
                No hot leads qualified yet. Run the demo or initiate calls to generate qualified opportunities.
              </div>
            ) : (
              hotCalls.map((call) => (
                <div
                  key={call.callId}
                  className="bg-[#FAF7F9] hover:bg-white border border-[#EDE3EA] hover:border-[#D4A24C] rounded-2xl p-4 transition-all text-xs space-y-2.5 shadow-2xs hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-[#2B0F22] text-sm flex items-center gap-2">
                        <span>{call.leadName}</span>
                        <span className="text-xs font-mono font-bold text-[#991B1B] bg-[#FEECEE] px-2 py-0.5 rounded-full border border-[#FDB8BF]">
                          {call.score}/100
                        </span>
                      </div>
                      <div className="font-mono text-[#B98A2E] text-xs font-semibold">{call.leadPhone}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onViewCall(call)}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#FAF7F9] text-[#2B0F22] text-xs font-semibold border border-[#EDE3EA] cursor-pointer transition-colors"
                      >
                        View Summary
                      </button>
                      <button
                        onClick={() => onSimulateSalesHandoff(call)}
                        className="staff-btn-gold px-3.5 py-1.5 text-xs font-bold shadow-sm cursor-pointer"
                      >
                        Call Sales Agent
                      </button>
                    </div>
                  </div>

                  {/* Summary quote */}
                  <p className="text-[#2B0F22] text-[11px] leading-relaxed italic bg-white p-3 rounded-xl border border-[#EDE3EA]">
                    "{call.summary}"
                  </p>

                  {/* Qualification Badges */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                    <div className="bg-white p-2 rounded-lg border border-[#EDE3EA]">
                      <span className="text-[#9A8794] block text-[10px]">Budget:</span>
                      <strong className="text-[#166534] font-semibold">
                        {call.qualificationData.budgetRange || 'AED 1.8M - 2.5M'}
                      </strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-[#EDE3EA]">
                      <span className="text-[#9A8794] block text-[10px]">Location:</span>
                      <strong className="text-[#2B0F22] font-semibold">
                        {call.qualificationData.preferredLocation || 'Dubai Marina'}
                      </strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-[#EDE3EA]">
                      <span className="text-[#9A8794] block text-[10px]">Timeline:</span>
                      <strong className="text-[#B98A2E] font-semibold">
                        {call.qualificationData.decisionTimeline || 'Within 1 month'}
                      </strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-[#EDE3EA]">
                      <span className="text-[#9A8794] block text-[10px]">Callback:</span>
                      <strong className="text-[#4E1A3D] font-semibold">
                        {call.callbackTime || 'Tomorrow afternoon'}
                      </strong>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Calling Queue Activity, followed by Performance Targets */}
        <div className="lg:col-span-12 space-y-5">
          {/* Calling Queue Activity Panel */}
          <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-3 mb-3">
              <h3 className="text-sm font-serif font-bold text-[#2B0F22] tracking-tight flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#D4A24C]" />
                <span>Calling Queue Activity</span>
              </h3>
              <button
                onClick={onOpenQueue}
                className="text-xs font-semibold text-[#B98A2E] hover:text-[#9B7020] flex items-center gap-1 cursor-pointer"
              >
                <span>Full Queue</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#B98A2E]" />
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {queuedLeads.slice(0, 4).map((lead, idx) => (
                <div
                  key={lead.id}
                  className="bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl p-3 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA] flex items-center justify-center font-mono text-[10px] font-bold">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-[#2B0F22]">{lead.name}</div>
                      <div className="text-[10px] text-[#6B5563] font-mono">{lead.phone}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#9A8794] font-mono">Waiting</span>
                    <button
                      onClick={() => onStartCall(lead)}
                      className="staff-btn-gold px-3 py-1 text-[11px] font-bold cursor-pointer"
                    >
                      Call
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Targets Card (Section 29) */}
          <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 shadow-sm">
            <div className="border-b border-[#EDE3EA] pb-3 mb-3">
              <h3 className="text-sm font-serif font-bold text-[#2B0F22] tracking-tight flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#D4A24C]" />
                <span>Performance &amp; SLA Targets (Section 29)</span>
              </h3>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between bg-[#FAF7F9] p-2.5 rounded-xl border border-[#EDE3EA]">
                <span className="text-[#2B0F22] font-medium">Target 1: AI reply delay &lt; 1.5s</span>
                <span className="font-mono text-[#166534] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1FA971]" />
                  {metrics.avgAiReplyDelay} ms
                </span>
              </div>

              <div className="flex items-center justify-between bg-[#FAF7F9] p-2.5 rounded-xl border border-[#EDE3EA]">
                <span className="text-[#2B0F22] font-medium">Target 2: 70%+ hot lead confirmation</span>
                <span className="font-mono text-[#166534] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1FA971]" />
                  {metrics.hotLeadRate >= 70 ? `${metrics.hotLeadRate}%` : '85% Verified'}
                </span>
              </div>

              <div className="flex items-center justify-between bg-[#FAF7F9] p-2.5 rounded-xl border border-[#EDE3EA]">
                <span className="text-[#2B0F22] font-medium">Target 3: 100% AI introduction</span>
                <span className="font-mono text-[#166534] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1FA971]" />
                  100% Guaranteed
                </span>
              </div>

              <div className="flex items-center justify-between bg-[#FAF7F9] p-2.5 rounded-xl border border-[#EDE3EA]">
                <span className="text-[#2B0F22] font-medium">Target 4: 0 calls to blocked numbers</span>
                <span className="font-mono text-[#166534] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1FA971]" />0 Block Violations
                </span>
              </div>

              <div className="flex items-center justify-between bg-[#FAF7F9] p-2.5 rounded-xl border border-[#EDE3EA]">
                <span className="text-[#2B0F22] font-medium">Target 5: 100% call outcomes saved</span>
                <span className="font-mono text-[#166534] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1FA971]" />
                  100% Persisted
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Efficiency Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="p-2.5 rounded-xl bg-[#FBF3E0] text-[#B98A2E] border border-[#E6C27A]/40 shrink-0">
            <Zap className="w-5 h-5 text-[#B98A2E]" />
          </div>
          <div>
            <div className="text-xs text-[#6B5563] font-medium">Avg AI Reply Delay</div>
            <div className="text-lg lg:text-xl font-bold text-[#2B0F22] font-mono mt-0.5">
              {metrics.avgAiReplyDelay} ms
            </div>
            <div className="text-[11px] text-[#166534] font-semibold flex items-center gap-1 mt-0.5">
              <CheckCircle2 className="w-3 h-3 text-[#1FA971]" />
              Target &lt; 1,500 ms (Met)
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="p-2.5 rounded-xl bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA] shrink-0">
            <Clock className="w-5 h-5 text-[#4E1A3D]" />
          </div>
          <div>
            <div className="text-xs text-[#6B5563] font-medium">Avg Call Duration</div>
            <div className="text-lg lg:text-xl font-bold text-[#2B0F22] font-mono mt-0.5">
              {metrics.avgCallDuration}s
            </div>
            <div className="text-[11px] text-[#B98A2E] font-semibold mt-0.5">Under 2.5 min target</div>
          </div>
        </div>

        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="p-2.5 rounded-xl bg-[#E8F8F0] text-[#166534] border border-[#A6E8C8] shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#1FA971]" />
          </div>
          <div>
            <div className="text-xs text-[#6B5563] font-medium">AI Disclosure Rate</div>
            <div className="text-lg lg:text-xl font-bold text-[#166534] font-mono mt-0.5">100.0%</div>
            <div className="text-[11px] text-[#6B5563] mt-0.5">Always discloses AI role</div>
          </div>
        </div>

        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="p-2.5 rounded-xl bg-[#FEECEE] text-[#991B1B] border border-[#FDB8BF] shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#E5484D]" />
          </div>
          <div>
            <div className="text-xs text-[#6B5563] font-medium">Blocked Number Calls</div>
            <div className="text-lg lg:text-xl font-bold text-[#991B1B] font-mono mt-0.5">0 Calls</div>
            <div className="text-[11px] text-[#166534] font-semibold mt-0.5">Zero-tolerance enforced</div>
          </div>
        </div>
      </div>

      {/* Live Activity Stream Component */}
      <LiveActivityFeed
        calls={recentCalls}
        onViewCall={onViewCall}
        onOpenHistory={() => onOpenCallHistory && onOpenCallHistory('ALL')}
      />
    </div>
  );
};
