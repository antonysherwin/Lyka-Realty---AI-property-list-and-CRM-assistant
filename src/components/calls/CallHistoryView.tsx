import React, { useState, useEffect } from 'react';
import { Search, Download, History, Flame, Phone, Clock, FileText } from 'lucide-react';
import { Call, CallOutcome } from '../../types';

interface CallHistoryViewProps {
  calls: Call[];
  onSelectCall: (call: Call) => void;
  initialFilter?: string;
  onFilterChange?: (filter: string) => void;
}

export const CallHistoryView: React.FC<CallHistoryViewProps> = ({
  calls,
  onSelectCall,
  initialFilter,
  onFilterChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<string>(initialFilter || 'ALL');

  useEffect(() => {
    if (initialFilter) {
      setOutcomeFilter(initialFilter);
    }
  }, [initialFilter]);

  const filteredCalls = calls.filter((c) => {
    const matchesSearch =
      c.leadName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.leadPhone.includes(searchQuery) ||
      c.callId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.summary && c.summary.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (outcomeFilter !== 'ALL' && c.outcome !== outcomeFilter) return false;
    return true;
  });

  const exportHistoryCsv = () => {
    const headers = ['callId', 'leadName', 'leadPhone', 'startTime', 'duration', 'outcome', 'score', 'summary', 'nextAction', 'delayMs'];
    const rows = calls.map((c) => [
      c.callId,
      `"${c.leadName}"`,
      `"${c.leadPhone}"`,
      `"${c.startTime}"`,
      c.duration,
      c.outcome,
      c.score,
      `"${c.summary || ''}"`,
      `"${c.nextAction || ''}"`,
      c.responseDelayMs || 0,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `lyka_call_history_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header bar */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#2B0F22] tracking-tight">Call History &amp; Transcripts</h2>
          <p className="text-xs text-[#6B5563] mt-0.5">
            {calls.length} total call recordings, transcripts, and qualification summaries stored.
          </p>
        </div>

        <button
          onClick={exportHistoryCsv}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-semibold border border-[#EDE3EA] transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#B98A2E]" />
          <span>Export History CSV</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#EDE3EA] rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-2 flex-1 max-w-md bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-[#9A8794]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search calls by lead name, phone, call ID, summary..."
            className="w-full bg-transparent text-xs text-[#2B0F22] placeholder-[#9A8794] focus:outline-none"
          />
        </div>

        {/* Outcome filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs py-1">
          {['ALL', 'HOT', 'WARM', 'COLD', 'OPT_OUT', 'NO_ANSWER', 'WRONG_NUMBER'].map((out) => {
            const count = out === 'ALL' ? calls.length : calls.filter((c) => c.outcome === out).length;
            const isSelected = outcomeFilter === out;

            return (
              <button
                key={out}
                onClick={() => {
                  setOutcomeFilter(out);
                  onFilterChange?.(out);
                }}
                title={`Show ${out.replace('_', ' ')} calls`}
                className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap text-xs ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#E6C27A] to-[#D4A24C] text-[#2E0D25] font-bold shadow-xs'
                    : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
                }`}
              >
                {out.replace('_', ' ')} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Calls Table */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#2B0F22]">
            <thead className="bg-[#FAF7F9] text-[#6B5563] font-semibold border-b border-[#EDE3EA] text-[11px]">
              <tr>
                <th className="p-3.5">Date / Call ID</th>
                <th className="p-3.5">Lead Contact</th>
                <th className="p-3.5">Duration &amp; Delay</th>
                <th className="p-3.5">Outcome &amp; Score</th>
                <th className="p-3.5">Summary Snapshot</th>
                <th className="p-3.5">Next Action</th>
                <th className="p-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE3EA]">
              {filteredCalls.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#9A8794]">
                    No calls found matching current filters.
                  </td>
                </tr>
              ) : (
                filteredCalls.map((call) => (
                  <tr
                    key={call.callId}
                    onClick={() => onSelectCall(call)}
                    className="hover:bg-[#FAF7F9] cursor-pointer transition-colors"
                  >
                    <td className="p-3.5 font-mono">
                      <div className="text-[#2B0F22] text-[11px] font-semibold">
                        {new Date(call.startTime).toLocaleDateString()}
                      </div>
                      <div className="text-[10px] text-[#6B5563]">
                        {new Date(call.startTime).toLocaleTimeString()}
                      </div>
                      <div className="text-[10px] text-[#9A8794]">{call.callId}</div>
                    </td>

                    <td className="p-3.5">
                      <div className="font-bold text-[#2B0F22] flex items-center gap-1.5">
                        <span>{call.leadName}</span>
                        {call.outcome === 'HOT' && (
                          <Flame className="w-3.5 h-3.5 text-[#E5484D] fill-[#E5484D]" />
                        )}
                      </div>
                      <div className="font-mono text-[#B98A2E] text-[11px] font-semibold">{call.leadPhone}</div>
                    </td>

                    <td className="p-3.5 font-mono text-[11px]">
                      <div className="font-bold text-[#2B0F22]">{call.duration}s</div>
                      <div className="text-[10px] text-[#B98A2E]">
                        {call.responseDelayMs ? `${call.responseDelayMs}ms` : '640ms'}
                      </div>
                    </td>

                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            call.outcome === 'HOT'
                              ? 'bg-[#FEECEE] text-[#991B1B] border-[#FDB8BF]'
                              : call.outcome === 'WARM'
                              ? 'bg-[#FEF7EC] text-[#92400E] border-[#FCE1B6]'
                              : call.outcome === 'COLD'
                              ? 'bg-[#EEF3FF] text-[#1D4ED8] border-[#C8D7FE]'
                              : 'bg-[#FAF7F9] text-[#6B5563] border-[#EDE3EA]'
                          }`}
                        >
                          {call.outcome}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#D4A24C]">
                          {call.score}/100
                        </span>
                      </div>
                    </td>

                    <td className="p-3.5 max-w-xs">
                      <p className="line-clamp-2 text-[11px] text-[#2B0F22] italic">
                        "{call.summary || 'Outbound qualification call completed.'}"
                      </p>
                    </td>

                    <td className="p-3.5 text-[11px] text-[#6B5563] font-medium">
                      {call.nextAction || 'None'}
                    </td>

                    <td className="p-3.5 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCall(call);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] hover:text-[#B98A2E] text-xs font-medium border border-[#EDE3EA] cursor-pointer transition-colors"
                      >
                        Transcript
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
