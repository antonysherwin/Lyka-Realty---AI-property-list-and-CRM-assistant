import React, { useState } from 'react';
import { ScrollText, ShieldAlert, Filter, Search, Download, ShieldCheck, Flame, User } from 'lucide-react';
import { AuditEvent } from '../../types';

interface AuditLogViewProps {
  logs: AuditEvent[];
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({ logs }) => {
  const [filterType, setFilterType] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.entity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.user.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (filterType === 'KILL_SWITCH' && !log.action.toLowerCase().includes('kill switch')) return false;
    if (filterType === 'OPT_OUT' && !log.action.toLowerCase().includes('opt-out')) return false;
    if (filterType === 'HOT_LEAD' && !log.action.toLowerCase().includes('hot lead')) return false;
    return true;
  });

  const exportAuditCsv = () => {
    const headers = ['id', 'timestamp', 'user', 'action', 'entity', 'details'];
    const rows = logs.map((l) => [
      l.id,
      `"${l.timestamp}"`,
      `"${l.user}"`,
      `"${l.action}"`,
      `"${l.entity}"`,
      `"${l.details.replace(/"/g, '""')}"`,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `lyka_audit_trail_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-serif font-bold text-[#2B0F22] tracking-tight">System Audit Log &amp; Governance Trail</h2>
            <span className="text-xs font-mono font-bold text-[#B98A2E] bg-[#FBF3E0] px-2.5 py-0.5 rounded-full border border-[#E6C27A]/40 uppercase">
              IMMUTABLE AUDIT LOG
            </span>
          </div>
          <p className="text-xs text-[#6B5563]">
            Records all user interactions, kill switch activations, compliance actions, and AI classification events.
          </p>
        </div>

        <button
          onClick={exportAuditCsv}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-semibold border border-[#EDE3EA] transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#B98A2E]" />
          <span>Export Audit Log</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#EDE3EA] rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-2 flex-1 max-w-md bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3.5 py-2">
          <Search className="w-4 h-4 text-[#9A8794]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search audit trail by user, action, entity or keywords..."
            className="w-full bg-transparent text-xs text-[#2B0F22] placeholder-[#9A8794] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 text-xs py-1">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 rounded-xl font-medium cursor-pointer transition-all text-xs ${
              filterType === 'ALL'
                ? 'bg-gradient-to-r from-[#E6C27A] to-[#D4A24C] text-[#2E0D25] font-bold shadow-xs'
                : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
            }`}
          >
            All Events ({logs.length})
          </button>
          <button
            onClick={() => setFilterType('KILL_SWITCH')}
            className={`px-3 py-1.5 rounded-xl font-medium cursor-pointer transition-all text-xs ${
              filterType === 'KILL_SWITCH'
                ? 'bg-[#E5484D] text-white font-bold shadow-xs'
                : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
            }`}
          >
            Kill Switch Events
          </button>
          <button
            onClick={() => setFilterType('OPT_OUT')}
            className={`px-3 py-1.5 rounded-xl font-medium cursor-pointer transition-all text-xs ${
              filterType === 'OPT_OUT'
                ? 'bg-[#FEECEE] text-[#991B1B] font-bold border border-[#FDB8BF]'
                : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
            }`}
          >
            Opt-Out Records
          </button>
          <button
            onClick={() => setFilterType('HOT_LEAD')}
            className={`px-3 py-1.5 rounded-xl font-medium cursor-pointer transition-all text-xs ${
              filterType === 'HOT_LEAD'
                ? 'bg-[#FEF7EC] text-[#92400E] font-bold border border-[#FCE1B6]'
                : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
            }`}
          >
            Hot Lead Events
          </button>
        </div>
      </div>

      {/* Events Table */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#2B0F22]">
            <thead className="bg-[#FAF7F9] text-[#6B5563] font-semibold border-b border-[#EDE3EA] text-[11px]">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Actor / User</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Entity Target</th>
                <th className="p-3.5">Details / Audit Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE3EA] text-xs">
              {filteredLogs.map((log) => {
                const isKillSwitch = log.action.toLowerCase().includes('kill switch');
                const isOptOut = log.action.toLowerCase().includes('opt-out');
                const isHot = log.action.toLowerCase().includes('hot lead');

                return (
                  <tr key={log.id} className="hover:bg-[#FAF7F9] transition-colors">
                    <td className="p-3.5 text-[#6B5563] font-mono">
                      <div className="font-semibold text-[#2B0F22]">{new Date(log.timestamp).toLocaleDateString()}</div>
                      <div className="text-[10px] text-[#9A8794]">{new Date(log.timestamp).toLocaleTimeString()}</div>
                    </td>

                    <td className="p-3.5 font-bold text-[#2B0F22]">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#B98A2E]" />
                        <span>{log.user}</span>
                      </div>
                    </td>

                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          isKillSwitch
                            ? 'bg-[#FEECEE] text-[#991B1B] border-[#FDB8BF]'
                            : isOptOut
                            ? 'bg-[#FDF0F5] text-[#9D174D] border-[#F7BFD7]'
                            : isHot
                            ? 'bg-[#FEF7EC] text-[#92400E] border-[#FCE1B6]'
                            : 'bg-[#FAF7F9] text-[#6B5563] border-[#EDE3EA]'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>

                    <td className="p-3.5 text-[#B98A2E] font-semibold">{log.entity}</td>

                    <td className="p-3.5 text-[#6B5563] max-w-md">
                      {log.details}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
