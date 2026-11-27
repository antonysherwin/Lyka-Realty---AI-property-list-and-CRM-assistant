import React, { useState, useEffect } from 'react';
import {
  Upload,
  Download,
  Search,
  Filter,
  Phone,
  Shield,
  ShieldAlert,
  CheckCircle,
  Plus,
  Flame,
  AlertCircle,
  MoreVertical,
  Calendar,
  RotateCcw,
  MessageSquare,
} from 'lucide-react';
import { Lead } from '../../types';
import { LeadChatModal } from './LeadChatModal';

interface LeadsViewProps {
  leads: Lead[];
  onStartCallWithLead: (lead: Lead) => void;
  onOpenImportModal: () => void;
  onSelectLeadDetail: (lead: Lead) => void;
  onQueueLead: (leadId: string) => void;
  onToggleBlockLead: (lead: Lead) => void;
  onResetDemoData?: () => void;
  initialFilter?: 'all' | 'eligible' | 'blocked' | 'hot' | 'completed';
}

export const LeadsView: React.FC<LeadsViewProps> = ({
  leads,
  onStartCallWithLead,
  onOpenImportModal,
  onSelectLeadDetail,
  onQueueLead,
  onToggleBlockLead,
  onResetDemoData,
  initialFilter,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'eligible' | 'blocked' | 'hot' | 'completed'>(initialFilter || 'all');
  const [selectedChatLead, setSelectedChatLead] = useState<Lead | null>(null);

  useEffect(() => {
    if (initialFilter) {
      setStatusFilter(initialFilter);
    }
  }, [initialFilter]);

  const filteredLeads = leads.filter((lead) => {
    if (!lead) return false;
    const nameStr = lead.name || '';
    const phoneStr = lead.phone || '';
    const interestStr = lead.propertyInterest || '';
    const locationStr = lead.location || '';
    const query = (searchQuery || '').toLowerCase();

    const matchesSearch =
      nameStr.toLowerCase().includes(query) ||
      phoneStr.includes(query) ||
      interestStr.toLowerCase().includes(query) ||
      locationStr.toLowerCase().includes(query);

    if (!matchesSearch) return false;

    if (statusFilter === 'eligible') {
      return Boolean(lead.consent) && Boolean(lead.source) && !lead.optOut && !lead.doNotCall && lead.status !== 'blocked';
    }
    if (statusFilter === 'blocked') {
      return Boolean(lead.optOut) || Boolean(lead.doNotCall) || !lead.consent || !lead.source || lead.status === 'blocked';
    }
    if (statusFilter === 'hot') {
      return lead.callOutcome === 'HOT' || (lead.score ?? 0) >= 75;
    }
    if (statusFilter === 'completed') {
      return lead.status === 'completed';
    }
    return true;
  });

  const exportCsv = () => {
    const headers = [
      'id',
      'name',
      'phone',
      'email',
      'source',
      'consent',
      'consentDate',
      'optOut',
      'doNotCall',
      'location',
      'budget',
      'propertyInterest',
      'timeline',
      'status',
      'outcome',
      'score',
      'notes',
    ];

    const rows = leads.filter(Boolean).map((l) => [
      l.id,
      `"${l.name || ''}"`,
      `"${l.phone || ''}"`,
      `"${l.email || ''}"`,
      `"${l.source || ''}"`,
      Boolean(l.consent),
      `"${l.consentDate || ''}"`,
      Boolean(l.optOut),
      Boolean(l.doNotCall),
      `"${l.location || ''}"`,
      `"${l.budget || ''}"`,
      `"${l.propertyInterest || ''}"`,
      `"${l.timeline || ''}"`,
      l.status || '',
      l.callOutcome || '',
      l.score ?? '',
      `"${l.notes || ''}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `lyka_leads_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getComplianceStatusBadge = (lead: Lead) => {
    if (lead.optOut) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEECEE] text-[#991B1B] border border-[#FDB8BF]">
          <ShieldAlert className="w-3 h-3 text-[#E5484D]" />
          Blocked: Opted Out
        </span>
      );
    }
    if (lead.doNotCall) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEECEE] text-[#991B1B] border border-[#FDB8BF]">
          <ShieldAlert className="w-3 h-3 text-[#E5484D]" />
          Blocked: Do Not Call
        </span>
      );
    }
    if (!lead.consent) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF7EC] text-[#92400E] border border-[#FCE1B6]">
          <AlertCircle className="w-3 h-3 text-[#F5A524]" />
          Blocked: No Consent
        </span>
      );
    }
    if (!lead.source || !lead.source.trim()) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF7EC] text-[#92400E] border border-[#FCE1B6]">
          <AlertCircle className="w-3 h-3 text-[#F5A524]" />
          Blocked: Missing Source
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E8F8F0] text-[#166534] border border-[#A6E8C8]">
        <CheckCircle className="w-3 h-3 text-[#1FA971]" />
        Eligible: Ready to Call
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#EDE3EA] rounded-2xl p-6 shadow-sm">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#2B0F22] tracking-tight">Leads Management</h2>
          <p className="text-xs text-[#6B5563] mt-0.5">
            {leads.length} approved leads • Pre-screened through express consent &amp; DNC compliance
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {onResetDemoData && (
            <button
              onClick={onResetDemoData}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-semibold border border-[#EDE3EA] transition-colors cursor-pointer"
              title="Restore all default 20 pre-configured leads"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#B98A2E]" />
              <span className="hidden sm:inline">Reset to Default Leads (20)</span>
            </button>
          )}

          <button
            onClick={exportCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-semibold border border-[#EDE3EA] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#B98A2E]" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={onOpenImportModal}
            className="staff-btn-gold shimmer-active flex items-center gap-1.5 px-4 py-2 text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95"
          >
            <Upload className="w-3.5 h-3.5 text-[#2E0D25]" />
            <span>Upload CSV</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#EDE3EA] rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-2 flex-1 max-w-md bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3.5 py-2">
          <Search className="w-4 h-4 text-[#9A8794]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, phone, location, interest..."
            className="w-full bg-transparent text-xs text-[#2B0F22] placeholder-[#9A8794] focus:outline-none"
          />
        </div>

        {/* Status filter chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs py-1">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer text-xs ${
              statusFilter === 'all'
                ? 'bg-gradient-to-r from-[#E6C27A] to-[#D4A24C] text-[#2E0D25] font-bold shadow-xs'
                : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
            }`}
          >
            All ({leads.filter(Boolean).length})
          </button>
          <button
            onClick={() => setStatusFilter('eligible')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer text-xs ${
              statusFilter === 'eligible'
                ? 'bg-[#E8F8F0] text-[#166534] border border-[#A6E8C8] font-bold shadow-xs'
                : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
            }`}
          >
            Eligible ({leads.filter((l) => l && l.consent && !l.optOut && !l.doNotCall).length})
          </button>
          <button
            onClick={() => setStatusFilter('hot')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer text-xs ${
              statusFilter === 'hot'
                ? 'bg-[#FEECEE] text-[#991B1B] border border-[#FDB8BF] font-bold shadow-xs'
                : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
            }`}
          >
            🔥 Hot Leads ({leads.filter((l) => l && (l.callOutcome === 'HOT' || (l.score ?? 0) >= 75)).length})
          </button>
          <button
            onClick={() => setStatusFilter('completed')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer text-xs ${
              statusFilter === 'completed'
                ? 'bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA] font-bold shadow-xs'
                : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
            }`}
          >
            Completed ({leads.filter((l) => l && l.status === 'completed').length})
          </button>
          <button
            onClick={() => setStatusFilter('blocked')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer text-xs ${
              statusFilter === 'blocked'
                ? 'bg-[#FAF7F9] text-[#991B1B] border border-[#FDB8BF] font-bold shadow-xs'
                : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
            }`}
          >
            Blocked ({leads.filter((l) => l && (l.optOut || l.doNotCall || !l.consent)).length})
          </button>
        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#2B0F22]">
            <thead className="bg-[#FAF7F9] text-[#6B5563] font-semibold border-b border-[#EDE3EA] text-[11px]">
              <tr>
                <th className="p-3.5">Lead Info</th>
                <th className="p-3.5">Source &amp; Consent</th>
                <th className="p-3.5">Compliance Status</th>
                <th className="p-3.5">Budget &amp; Location</th>
                <th className="p-3.5">Outcome / Score</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE3EA]">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#9A8794]">
                    No leads matching criteria found.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const isEligible = lead.consent && Boolean(lead.source) && !lead.optOut && !lead.doNotCall;

                  return (
                    <tr key={lead.id} className="hover:bg-[#FAF7F9] transition-colors">
                      {/* Name & Phone */}
                      <td className="p-3.5">
                        <div
                          onClick={() => onSelectLeadDetail(lead)}
                          className="font-bold text-[#2B0F22] hover:text-[#B98A2E] cursor-pointer flex items-center gap-1.5"
                        >
                          {lead.name}
                          {lead.callOutcome === 'HOT' && (
                            <Flame className="w-3.5 h-3.5 text-[#E5484D] fill-[#E5484D]" />
                          )}
                        </div>
                        <div className="font-mono text-[#B98A2E] text-[11px] font-semibold">{lead.phone}</div>
                        {lead.email && <div className="text-[10px] text-[#9A8794]">{lead.email}</div>}
                      </td>

                      {/* Source & Consent */}
                      <td className="p-3.5">
                        <div className="font-medium text-[#2B0F22]">{lead.source}</div>
                        <div className="text-[10px] text-[#6B5563]">
                          Consent: {lead.consent ? 'Verified Express' : 'Missing'} •{' '}
                          {lead.consentDate ? new Date(lead.consentDate).toLocaleDateString() : 'N/A'}
                        </div>
                      </td>

                      {/* Compliance Status */}
                      <td className="p-3.5">{getComplianceStatusBadge(lead)}</td>

                      {/* Budget & Location */}
                      <td className="p-3.5">
                        <div className="text-[#166534] font-semibold">{lead.budget || 'Not specified'}</div>
                        <div className="text-[11px] text-[#2B0F22] font-medium">{lead.location || 'Undecided'}</div>
                        <div className="text-[10px] text-[#9A8794]">{lead.propertyInterest}</div>
                      </td>

                      {/* Outcome & Score */}
                      <td className="p-3.5">
                        {lead.callOutcome ? (
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                lead.callOutcome === 'HOT'
                                  ? 'bg-[#FEECEE] text-[#991B1B] border-[#FDB8BF]'
                                  : lead.callOutcome === 'WARM'
                                  ? 'bg-[#FEF7EC] text-[#92400E] border-[#FCE1B6]'
                                  : lead.callOutcome === 'COLD'
                                  ? 'bg-[#EEF3FF] text-[#1D4ED8] border-[#C8D7FE]'
                                  : 'bg-[#FAF7F9] text-[#6B5563] border-[#EDE3EA]'
                              }`}
                            >
                              {lead.callOutcome}
                            </span>
                            {lead.score !== undefined && (
                              <span className="font-mono text-xs font-bold text-[#D4A24C]">
                                {lead.score}/100
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#9A8794] font-mono text-[11px]">Uncalled</span>
                        )}
                      </td>

                      {/* Row Actions */}
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Dedicated View Chat Details Button */}
                          <button
                            onClick={() => setSelectedChatLead(lead)}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold shadow-2xs transition-all cursor-pointer ${
                              lead.chatTranscript && lead.chatTranscript.length > 0
                                ? 'bg-[#FBF3E0] hover:bg-[#f5ebd4] text-[#B98A2E] border border-[#E6C27A]'
                                : 'bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#6B5563] hover:text-[#2B0F22] border border-[#EDE3EA]'
                            }`}
                            title={
                              lead.chatTranscript && lead.chatTranscript.length > 0
                                ? `View AI Chat Transcript (${lead.chatTranscript.length} messages)`
                                : 'View AI Chat Transcript'
                            }
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#B98A2E]" />
                            <span>Chat</span>
                            {lead.chatTranscript && lead.chatTranscript.length > 0 && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#1FA971] animate-pulse ml-0.5" />
                            )}
                          </button>

                          {isEligible ? (
                            <button
                              onClick={() => onStartCallWithLead(lead)}
                              className="staff-btn-gold flex items-center gap-1 px-3 py-1.5 text-xs font-bold shadow-xs transition-all cursor-pointer"
                              title="Start simulated test call"
                            >
                              <Phone className="w-3 h-3 text-[#2E0D25]" />
                              <span>Call</span>
                            </button>
                          ) : (
                            <button
                              disabled
                              className="px-2.5 py-1.5 rounded-xl bg-[#FAF7F9] text-[#9A8794] text-[10px] cursor-not-allowed border border-[#EDE3EA]"
                              title="Blocked by compliance rules"
                            >
                              Blocked
                            </button>
                          )}

                          <button
                            onClick={() => onSelectLeadDetail(lead)}
                            className="p-1.5 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#6B5563] hover:text-[#2B0F22] border border-[#EDE3EA] cursor-pointer transition-colors"
                            title="View Lead Details"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dedicated Chat Transcript Modal */}
      {selectedChatLead && (
        <LeadChatModal
          lead={selectedChatLead}
          onClose={() => setSelectedChatLead(null)}
          onStartCall={onStartCallWithLead}
        />
      )}
    </div>
  );
};
