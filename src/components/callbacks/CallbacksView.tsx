import React, { useState } from 'react';
import { Calendar, Clock, User, Phone, CheckCircle, XCircle, Plus } from 'lucide-react';
import { Callback, Lead } from '../../types';

interface CallbacksViewProps {
  callbacks: Callback[];
  leads: Lead[];
  onAddCallback: (cb: Callback) => void;
  onUpdateStatus: (id: string, status: 'Scheduled' | 'Completed' | 'Cancelled') => void;
  onCallLead: (lead: Lead) => void;
}

export const CallbacksView: React.FC<CallbacksViewProps> = ({
  callbacks,
  leads,
  onAddCallback,
  onUpdateStatus,
  onCallLead,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState(leads[0]?.id || '');
  const [date, setDate] = useState('Tomorrow');
  const [time, setTime] = useState('14:00 (2:00 PM)');
  const [agent, setAgent] = useState('Michael Sterling (Senior Waterfront Advisor)');
  const [notes, setNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Scheduled' | 'Completed' | 'Cancelled'>('all');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const lead = leads.find((l) => l.id === selectedLeadId);
    if (!lead) return;

    onAddCallback({
      id: 'cb_' + Date.now(),
      leadId: lead.id,
      leadName: lead.name,
      leadPhone: lead.phone,
      callbackDate: date,
      callbackTime: time,
      assignedAgent: agent,
      status: 'Scheduled',
      notes: notes || 'Scheduled via AI Outbound Agent',
      createdAt: new Date().toISOString(),
    });

    setNotes('');
    setShowAddForm(false);
  };

  const filteredCallbacks = callbacks.filter((cb) => {
    const matchesSearch =
      searchQuery === '' ||
      cb.leadName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cb.leadPhone.includes(searchQuery) ||
      cb.assignedAgent.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (cb.notes && cb.notes.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || cb.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-white border border-[#EDE3EA] shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-5 h-5 text-[#B98A2E]" />
            <h2 className="text-xl font-serif font-bold text-[#2B0F22] tracking-tight">Scheduled Agent Callbacks</h2>
            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA] font-semibold">
              {callbacks.length} Total Callbacks
            </span>
          </div>
          <p className="text-xs text-[#6B5563]">
            High-intent customer callbacks booked via Customer AI and outbound qualification dialer.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="staff-btn-gold shimmer-active flex items-center gap-2 px-5 py-2.5 text-xs font-bold shadow-sm transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#2E0D25]" />
          <span>Schedule New Callback</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="p-4 rounded-2xl bg-white border border-[#EDE3EA] flex flex-col md:flex-row items-center justify-between gap-3 text-xs shadow-sm">
        <div className="relative w-full md:w-80">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search lead name, phone, agent..."
            className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3.5 py-2 text-[#2B0F22] placeholder-[#9A8794] focus:outline-none focus:border-[#D4A24C]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs w-full md:w-auto py-1">
          {(['all', 'Scheduled', 'Completed', 'Cancelled'] as const).map((st) => {
            const count = st === 'all' ? callbacks.length : callbacks.filter((c) => c.status === st).length;
            const isSelected = statusFilter === st;

            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap text-xs ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#E6C27A] to-[#D4A24C] text-[#2E0D25] font-bold shadow-xs'
                    : 'bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA]'
                }`}
              >
                {st === 'all' ? 'All Callbacks' : st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Add Callback Form */}
      {showAddForm && (
        <form onSubmit={handleCreate} className="bg-white border border-[#D4A24C] rounded-2xl p-6 space-y-4 text-xs shadow-md animate-in slide-in-from-top duration-200">
          <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-3">
            <h3 className="font-bold text-sm text-[#2B0F22] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#B98A2E]" />
              <span>Book Licensed Sales Agent Callback</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="p-1 rounded-lg hover:bg-[#FAF7F9] text-[#9A8794] hover:text-[#2B0F22] cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Select Lead *</label>
              <select
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] cursor-pointer focus:outline-none focus:border-[#D4A24C]"
              >
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.phone})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Date *</label>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Time *</label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Assigned Agent *</label>
              <select
                value={agent}
                onChange={(e) => setAgent(e.target.value)}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] cursor-pointer focus:outline-none focus:border-[#D4A24C]"
              >
                <option value="Michael Sterling (Senior Waterfront Advisor)">Michael Sterling (Senior Waterfront Advisor)</option>
                <option value="Layla Al-Sayed (Head of Investments)">Layla Al-Sayed (Head of Investments)</option>
                <option value="Zayn Tariq (Sales Executive)">Zayn Tariq (Sales Executive)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[#2B0F22] font-semibold">Notes / Floor Plan Requirements</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Pre-approved mortgage, send 2-bed Marina layouts..."
              className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] placeholder-[#9A8794] focus:outline-none focus:border-[#D4A24C]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] border border-[#EDE3EA] text-[#2B0F22] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="staff-btn-gold px-5 py-2 text-xs font-bold cursor-pointer"
            >
              Confirm Booking
            </button>
          </div>
        </form>
      )}

      {/* Callbacks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {filteredCallbacks.length === 0 ? (
          <div className="col-span-3 p-8 text-center text-[#9A8794] bg-white border border-dashed border-[#DEC9D7] rounded-2xl">
            No callbacks found matching criteria.
          </div>
        ) : (
          filteredCallbacks.map((cb) => {
            const lead = leads.find((l) => l.id === cb.leadId);

            return (
              <div
                key={cb.id}
                className="bg-white border border-[#EDE3EA] hover:border-[#D4A24C] rounded-2xl p-5 space-y-3.5 text-xs shadow-xs hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-3">
                  <div>
                    <div className="font-bold text-[#2B0F22] text-sm">{cb.leadName}</div>
                    <div className="font-mono text-[#B98A2E] text-[11px] font-semibold">{cb.leadPhone}</div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      cb.status === 'Scheduled'
                        ? 'bg-[#FEF7EC] text-[#92400E] border-[#FCE1B6]'
                        : cb.status === 'Completed'
                        ? 'bg-[#E8F8F0] text-[#166534] border-[#A6E8C8]'
                        : 'bg-[#FAF7F9] text-[#6B5563] border-[#EDE3EA]'
                    }`}
                  >
                    {cb.status}
                  </span>
                </div>

                <div className="space-y-1.5 text-[#6B5563]">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#B98A2E]" />
                    <span>Date: <span className="text-[#2B0F22] font-semibold">{cb.callbackDate}</span></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#D4A24C]" />
                    <span>Time: <span className="text-[#2B0F22] font-semibold">{cb.callbackTime}</span></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-[#4E1A3D]" />
                    <span>Agent: <span className="text-[#2B0F22] font-semibold">{cb.assignedAgent}</span></span>
                  </div>
                </div>

                {cb.notes && (
                  <p className="bg-[#FAF7F9] p-3 rounded-xl text-[11px] text-[#2B0F22] italic border border-[#EDE3EA]">
                    "{cb.notes}"
                  </p>
                )}

                {/* Status toggle actions */}
                <div className="flex items-center justify-between pt-2 border-t border-[#EDE3EA]">
                  {lead ? (
                    <button
                      onClick={() => onCallLead(lead)}
                      className="staff-btn-gold flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <Phone className="w-3 h-3 text-[#2E0D25]" />
                      <span>Dial Lead</span>
                    </button>
                  ) : <div />}

                  <div className="flex items-center gap-2 ml-auto">
                    {cb.status !== 'Completed' && (
                      <button
                        onClick={() => onUpdateStatus(cb.id, 'Completed')}
                        className="px-3 py-1.5 rounded-xl bg-[#E8F8F0] hover:bg-[#d8f3e5] text-[#166534] border border-[#A6E8C8] text-xs font-bold cursor-pointer transition-colors"
                      >
                        Done
                      </button>
                    )}
                    {cb.status !== 'Cancelled' && (
                      <button
                        onClick={() => onUpdateStatus(cb.id, 'Cancelled')}
                        className="px-3 py-1.5 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#6B5563] hover:text-[#2B0F22] border border-[#EDE3EA] text-xs font-semibold cursor-pointer transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
