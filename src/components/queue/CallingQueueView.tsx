import React, { useState } from 'react';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  PhoneCall,
  Clock,
  ShieldAlert,
  CheckCircle,
  AlertTriangle,
  Sliders,
  ListOrdered,
  Users,
} from 'lucide-react';
import { Lead, SystemSettings } from '../../types';
import { AnimatedNumber } from '../staff-ui/AnimatedNumber';

interface CallingQueueViewProps {
  leads: Lead[];
  onStartCall: (lead: Lead) => void;
  isQueueRunning: boolean;
  onToggleQueue: (running: boolean) => void;
  settings: SystemSettings;
  onUpdateSettings: (newSettings: SystemSettings) => void;
  activeCallingLeadId?: string;
}

export const CallingQueueView: React.FC<CallingQueueViewProps> = ({
  leads,
  onStartCall,
  isQueueRunning,
  onToggleQueue,
  settings,
  onUpdateSettings,
  activeCallingLeadId,
}) => {
  const [showConfig, setShowConfig] = useState(false);

  // Categorize leads
  const eligibleLeads = leads.filter(
    (l) => l.consent && Boolean(l.source) && !l.optOut && !l.doNotCall && l.status !== 'blocked'
  );
  const queuedLeads = eligibleLeads.filter((l) => l.status === 'new' || l.status === 'queued');
  const completedLeads = leads.filter((l) => l.status === 'completed');
  const blockedLeads = leads.filter(
    (l) => l.optOut || l.doNotCall || !l.consent || !l.source || l.status === 'blocked'
  );

  const handleCallNext = () => {
    if (queuedLeads.length > 0) {
      onStartCall(queuedLeads[0]);
    }
  };

  const handleRetryFailed = () => {
    const failedLeads = leads.filter((l) => l.callOutcome === 'NO_ANSWER' && l.retryCount < settings.maxRetries);
    if (failedLeads.length > 0) {
      onStartCall(failedLeads[0]);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Queue Header & Global Controls */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-serif font-bold text-[#2B0F22] tracking-tight">
              Outbound Calling Queue
            </h2>
            <span
              className={`px-3 py-1 rounded-full text-xs font-mono font-bold flex items-center gap-1.5 ${
                isQueueRunning
                  ? 'bg-[#E8F8F0] text-[#166534] border border-[#A6E8C8]'
                  : 'bg-[#FAF7F9] text-[#6B5563] border border-[#EDE3EA]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isQueueRunning ? 'bg-[#1FA971] live-pulse-dot' : 'bg-[#9A8794]'
                }`}
              />
              {isQueueRunning ? 'QUEUE ACTIVE (PROCESSING)' : 'QUEUE PAUSED'}
            </span>
          </div>
          <p className="text-xs text-[#6B5563] mt-1">
            Automated dialer respects compliance gate, calling hours, and retry limits.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          {isQueueRunning ? (
            <button
              onClick={() => onToggleQueue(false)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5A524] hover:bg-[#e09315] text-[#2E0D25] text-xs font-bold shadow-md shadow-[#F5A524]/20 transition-all cursor-pointer"
            >
              <Pause className="w-4 h-4 text-[#2E0D25]" />
              <span>Pause Queue</span>
            </button>
          ) : (
            <button
              onClick={() => onToggleQueue(true)}
              disabled={queuedLeads.length === 0 || settings.killSwitchActive}
              className="staff-btn-gold shimmer-active flex items-center gap-2 px-5 py-2.5 disabled:opacity-40 text-xs font-bold shadow-md transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 text-[#2E0D25]" />
              <span>Start Queue ({queuedLeads.length})</span>
            </button>
          )}

          <button
            onClick={handleCallNext}
            disabled={queuedLeads.length === 0 || settings.killSwitchActive}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] disabled:opacity-40 text-[#2B0F22] text-xs font-semibold border border-[#EDE3EA] transition-colors cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5 text-[#B98A2E]" />
            <span>Call Next</span>
          </button>

          <button
            onClick={handleRetryFailed}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-semibold border border-[#EDE3EA] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#B98A2E]" />
            <span>Retry Failed</span>
          </button>

          <button
            onClick={() => setShowConfig(!showConfig)}
            className="p-2.5 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#6B5563] hover:text-[#2B0F22] border border-[#EDE3EA] transition-colors cursor-pointer"
            title="Configure Queue Dialer Settings"
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dialer Settings Panel (Collapsible) */}
      {showConfig && (
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs text-[#2B0F22] shadow-sm animate-in fade-in duration-150">
          <div>
            <label className="block text-[11px] font-semibold text-[#6B5563] mb-1.5">Max Retries per Lead</label>
            <input
              type="number"
              min={1}
              max={5}
              value={settings.maxRetries}
              onChange={(e) => onUpdateSettings({ ...settings, maxRetries: Number(e.target.value) })}
              className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-1.5 text-[#2B0F22] font-mono focus:border-[#D4A24C] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6B5563] mb-1.5">Delay Between Calls (sec)</label>
            <input
              type="number"
              min={1}
              max={30}
              value={settings.delayBetweenCallsSeconds}
              onChange={(e) =>
                onUpdateSettings({ ...settings, delayBetweenCallsSeconds: Number(e.target.value) })
              }
              className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-1.5 text-[#2B0F22] font-mono focus:border-[#D4A24C] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6B5563] mb-1.5">Calling Hours Start</label>
            <input
              type="time"
              value={settings.callingHoursStart}
              onChange={(e) => onUpdateSettings({ ...settings, callingHoursStart: e.target.value })}
              className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-1.5 text-[#2B0F22] font-mono focus:border-[#D4A24C] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6B5563] mb-1.5">Calling Hours End</label>
            <input
              type="time"
              value={settings.callingHoursEnd}
              onChange={(e) => onUpdateSettings({ ...settings, callingHoursEnd: e.target.value })}
              className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-1.5 text-[#2B0F22] font-mono focus:border-[#D4A24C] focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Queue Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 text-center shadow-xs">
          <div className="text-[11px] text-[#6B5563] uppercase font-mono font-semibold">Queue Size</div>
          <div className="text-2xl font-bold text-[#2B0F22] font-sans mt-1">
            <AnimatedNumber value={leads.length} />
          </div>
        </div>
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 text-center shadow-xs">
          <div className="text-[11px] text-[#B98A2E] uppercase font-mono font-semibold">Remaining to Call</div>
          <div className="text-2xl font-bold text-[#D4A24C] font-sans mt-1">
            <AnimatedNumber value={queuedLeads.length} />
          </div>
        </div>
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 text-center shadow-xs">
          <div className="text-[11px] text-[#166534] uppercase font-mono font-semibold">Eligible Consented</div>
          <div className="text-2xl font-bold text-[#166534] font-sans mt-1">
            <AnimatedNumber value={eligibleLeads.length} />
          </div>
        </div>
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 text-center shadow-xs">
          <div className="text-[11px] text-[#4E1A3D] uppercase font-mono font-semibold">Completed Calls</div>
          <div className="text-2xl font-bold text-[#2B0F22] font-sans mt-1">
            <AnimatedNumber value={completedLeads.length} />
          </div>
        </div>
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 text-center shadow-xs">
          <div className="text-[11px] text-[#991B1B] uppercase font-mono font-semibold">Blocked / Opt-Out</div>
          <div className="text-2xl font-bold text-[#E5484D] font-sans mt-1">
            <AnimatedNumber value={blockedLeads.length} />
          </div>
        </div>
      </div>

      {/* Queue Items Table */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 bg-[#FAF7F9] border-b border-[#EDE3EA] text-xs font-semibold text-[#2B0F22] flex items-center justify-between">
          <span className="flex items-center gap-2">
            <ListOrdered className="w-4 h-4 text-[#D4A24C]" />
            <span className="font-bold">Active Queue Sequence ({queuedLeads.length} Waiting)</span>
          </span>
          <span className="text-[#6B5563] text-[11px]">Auto-advances to next eligible lead</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#2B0F22]">
            <thead className="bg-[#FAF7F9] text-[#6B5563] font-semibold border-b border-[#EDE3EA] text-[11px]">
              <tr>
                <th className="p-3.5">Order / Lead</th>
                <th className="p-3.5">Source &amp; Consent</th>
                <th className="p-3.5">Priority</th>
                <th className="p-3.5">Retry Info</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE3EA]">
              {queuedLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#9A8794]">
                    Queue is currently empty! All eligible leads have been processed.
                  </td>
                </tr>
              ) : (
                queuedLeads.map((lead, index) => {
                  const isCurrent = activeCallingLeadId === lead.id;

                  return (
                    <tr
                      key={lead.id}
                      className={`hover:bg-[#FAF7F9] transition-colors ${
                        isCurrent ? 'bg-[#FDFBF5] border-l-4 border-l-[#D4A24C]' : ''
                      }`}
                    >
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-[#9A8794] font-bold text-[11px] w-6">
                            #{index + 1}
                          </span>
                          <div>
                            <div className="font-bold text-[#2B0F22]">{lead.name}</div>
                            <div className="font-mono text-[#B98A2E] text-[11px]">{lead.phone}</div>
                          </div>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <div className="font-medium text-[#2B0F22]">{lead.source}</div>
                        <div className="text-[10px] text-[#166534] font-semibold">Consent Verified</div>
                      </td>

                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            lead.priority === 'high'
                              ? 'bg-[#FEECEE] text-[#991B1B] border border-[#FDB8BF]'
                              : lead.priority === 'medium'
                              ? 'bg-[#FEF7EC] text-[#92400E] border border-[#FCE1B6]'
                              : 'bg-[#FAF7F9] text-[#6B5563] border border-[#EDE3EA]'
                          }`}
                        >
                          {lead.priority}
                        </span>
                      </td>

                      <td className="p-3.5 font-mono text-[11px]">
                        <div>
                          Attempt: {lead.retryCount} / {settings.maxRetries}
                        </div>
                        {lead.lastAttempt && (
                          <div className="text-[10px] text-[#9A8794]">
                            Last: {new Date(lead.lastAttempt).toLocaleTimeString()}
                          </div>
                        )}
                      </td>

                      <td className="p-3.5">
                        {isCurrent ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF7EC] text-[#92400E] border border-[#FCE1B6] animate-pulse">
                            CALLING NOW
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#FAF7F9] text-[#6B5563] border border-[#EDE3EA]">
                            Queued
                          </span>
                        )}
                      </td>

                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => onStartCall(lead)}
                          className="staff-btn-gold px-3.5 py-1.5 text-xs font-bold cursor-pointer shadow-xs"
                        >
                          Call Now
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
