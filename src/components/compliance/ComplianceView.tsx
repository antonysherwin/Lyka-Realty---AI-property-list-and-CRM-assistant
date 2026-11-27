import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, UserX, AlertTriangle, Plus, Trash2, CheckCircle2, Lock } from 'lucide-react';
import { BlockListItem } from '../../types';
import { AnimatedNumber } from '../staff-ui/AnimatedNumber';

interface ComplianceViewProps {
  blockList: BlockListItem[];
  onAddBlockListItem: (item: BlockListItem) => void;
  onRemoveBlockListItem: (phone: string) => void;
  consentedCount: number;
  blockedCount: number;
  optOutCount: number;
  dncCount: number;
}

export const ComplianceView: React.FC<ComplianceViewProps> = ({
  blockList,
  onAddBlockListItem,
  onRemoveBlockListItem,
  consentedCount,
  blockedCount,
  optOutCount,
  dncCount,
}) => {
  const [newPhone, setNewPhone] = useState('');
  const [newName, setNewName] = useState('');
  const [newReason, setNewReason] = useState<BlockListItem['reason']>('Admin Block');
  const [showAddForm, setShowAddForm] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhone.trim()) return;

    onAddBlockListItem({
      id: 'blk_' + Date.now(),
      phone: newPhone.trim(),
      name: newName.trim() || undefined,
      reason: newReason,
      dateAdded: new Date().toISOString(),
      source: 'Compliance Officer Manual Entry',
      addedBy: 'Admin (Compliance Desk)',
      permanent: newReason === 'Customer Opt-Out' || newReason === 'Do Not Call',
    });

    setNewPhone('');
    setNewName('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-serif font-bold text-[#2B0F22] tracking-tight">Compliance Gate &amp; Opt-Out Registry</h2>
            <span className="text-xs font-mono font-bold text-[#166534] bg-[#E8F8F0] px-2.5 py-0.5 rounded-full border border-[#A6E8C8]">
              ZERO-VIOLATION ENFORCEMENT
            </span>
          </div>
          <p className="text-xs text-[#6B5563]">
            Automated screening gate: Prior express consent verification, National DNC checks, and permanent opt-out enforcement.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E5484D] hover:bg-[#d4373c] text-white text-xs font-bold shadow-md shadow-[#E5484D]/25 transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Number to Block List</span>
        </button>
      </div>

      {/* Compliance Gate Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 text-center shadow-xs">
          <div className="text-[11px] text-[#166534] font-mono font-bold">Consented Leads</div>
          <div className="text-2xl font-bold text-[#166534] font-sans mt-1">
            <AnimatedNumber value={consentedCount} />
          </div>
        </div>
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 text-center shadow-xs">
          <div className="text-[11px] text-[#991B1B] font-mono font-bold">Opt-Out Records</div>
          <div className="text-2xl font-bold text-[#E5484D] font-sans mt-1">
            <AnimatedNumber value={optOutCount} />
          </div>
        </div>
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 text-center shadow-xs">
          <div className="text-[11px] text-[#B98A2E] font-mono font-bold">Do Not Call (DNC)</div>
          <div className="text-2xl font-bold text-[#D4A24C] font-sans mt-1">
            <AnimatedNumber value={dncCount} />
          </div>
        </div>
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 text-center shadow-xs">
          <div className="text-[11px] text-[#6B5563] font-mono font-bold">Calls Blocked</div>
          <div className="text-2xl font-bold text-[#2B0F22] font-sans mt-1">
            <AnimatedNumber value={blockedCount} />
          </div>
        </div>
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-4 text-center shadow-xs">
          <div className="text-[11px] text-[#166534] font-mono font-bold">Compliance Failures</div>
          <div className="text-2xl font-bold text-[#166534] font-sans mt-1 flex items-center justify-center gap-1">
            <CheckCircle2 className="w-4 h-4 text-[#1FA971]" />
            0 Violations
          </div>
        </div>
      </div>

      {/* Manual Block Form */}
      {showAddForm && (
        <form onSubmit={handleAdd} className="bg-white border border-[#FDB8BF] rounded-2xl p-5 space-y-4 text-xs shadow-md animate-in slide-in-from-top duration-200">
          <h3 className="font-bold text-[#991B1B] flex items-center gap-2 text-sm font-serif">
            <ShieldAlert className="w-4 h-4 text-[#E5484D]" />
            <span>Add Number to Permanent Block List</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[#6B5563] font-semibold mb-1.5">Phone Number *</label>
              <input
                type="text"
                required
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+971 50 000 0000"
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] font-mono focus:outline-none focus:border-[#E5484D]"
              />
            </div>

            <div>
              <label className="block text-[#6B5563] font-semibold mb-1.5">Name (Optional)</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Customer Name"
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#E5484D]"
              />
            </div>

            <div>
              <label className="block text-[#6B5563] font-semibold mb-1.5">Reason</label>
              <select
                value={newReason}
                onChange={(e) => setNewReason(e.target.value as any)}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#E5484D] cursor-pointer"
              >
                <option value="Customer Opt-Out">Customer Opt-Out (Permanent)</option>
                <option value="Do Not Call">Do Not Call Registry (Permanent)</option>
                <option value="Wrong Number">Wrong Number</option>
                <option value="Admin Block">Admin Block</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl bg-[#FAF7F9] text-[#6B5563] hover:bg-[#F3E6EE] border border-[#EDE3EA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#E5484D] hover:bg-[#d4373c] text-white font-bold cursor-pointer shadow-sm"
            >
              Save to Block List
            </button>
          </div>
        </form>
      )}

      {/* Block List Table */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 bg-[#FAF7F9] border-b border-[#EDE3EA] text-xs font-semibold text-[#2B0F22] flex items-center justify-between">
          <span className="font-bold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#E5484D]" />
            <span>Permanent Do-Not-Call &amp; Block List ({blockList.length} Numbers)</span>
          </span>
          <span className="text-[11px] text-[#6B5563]">Strictly blocks all dialing attempts</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#2B0F22]">
            <thead className="bg-[#FAF7F9] text-[#6B5563] font-semibold border-b border-[#EDE3EA] text-[11px]">
              <tr>
                <th className="p-3.5">Phone Number</th>
                <th className="p-3.5">Associated Lead</th>
                <th className="p-3.5">Reason</th>
                <th className="p-3.5">Date Added</th>
                <th className="p-3.5">Source &amp; Added By</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE3EA]">
              {blockList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#9A8794]">
                    No numbers currently blocked.
                  </td>
                </tr>
              ) : (
                blockList.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF7F9] transition-colors">
                    <td className="p-3.5 font-mono text-[#991B1B] font-bold">{item.phone}</td>
                    <td className="p-3.5 font-bold text-[#2B0F22]">{item.name || 'N/A'}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEECEE] text-[#991B1B] border border-[#FDB8BF]">
                        {item.reason}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-[#6B5563] text-[11px]">
                      {new Date(item.dateAdded).toLocaleDateString()} {new Date(item.dateAdded).toLocaleTimeString()}
                    </td>
                    <td className="p-3.5 text-[#6B5563] text-[11px]">
                      <div>{item.source}</div>
                      <div className="text-[10px] text-[#9A8794]">By: {item.addedBy}</div>
                    </td>
                    <td className="p-3.5 text-right">
                      {item.permanent ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#B98A2E] font-mono font-semibold">
                          <Lock className="w-3.5 h-3.5 text-[#D4A24C]" />
                          Permanent
                        </span>
                      ) : (
                        <button
                          onClick={() => onRemoveBlockListItem(item.phone)}
                          className="px-2.5 py-1 rounded-xl bg-[#FAF7F9] hover:bg-[#FEECEE] text-[#991B1B] border border-[#EDE3EA] text-[11px] font-semibold cursor-pointer transition-colors"
                        >
                          Remove
                        </button>
                      )}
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
