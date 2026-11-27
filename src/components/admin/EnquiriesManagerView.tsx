import React, { useState, useEffect } from 'react';
import { EnquiryRecord } from '../../types/property';
import { EnquiryService } from '../../services/EnquiryService';
import {
  Calendar,
  Phone,
  Mail,
  User,
  CheckCircle2,
  CalendarClock,
  Filter,
  Search,
  Building,
  Clock,
  MessageSquare,
} from 'lucide-react';

interface EnquiriesManagerViewProps {
  onToast: (msg: string) => void;
}

export const EnquiriesManagerView: React.FC<EnquiriesManagerViewProps> = ({ onToast }) => {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const loadEnquiries = () => {
    setEnquiries(EnquiryService.getEnquiries());
  };

  useEffect(() => {
    loadEnquiries();
  }, []);

  const handleUpdateStatus = (id: string, status: EnquiryRecord['enquiry_status']) => {
    EnquiryService.updateEnquiryStatus(id, status);
    loadEnquiries();
    onToast(`Enquiry #${id} status updated to ${status}.`);
  };

  const filtered = enquiries.filter((e) => {
    const matchesStatus = statusFilter === 'all' || e.enquiry_status === statusFilter;
    const matchesSearch =
      search === '' ||
      e.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      e.customer_phone.includes(search) ||
      e.enquiry_id.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#3B1230] via-[#4E1A3D] to-[#2E0D25] border border-[#4E1A3D]/40 text-white shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="p-2 rounded-xl bg-[#D4A24C]/20 border border-[#D4A24C]/30 text-[#E6C27A]">
              <CalendarClock className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-serif font-bold text-white tracking-tight">Customer Enquiries & Viewings</h2>
            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white/10 text-[#E6C27A] border border-[#D4A24C]/40 font-semibold">
              {enquiries.length} Requests
            </span>
          </div>
          <p className="text-xs text-[#E5D7E0] max-w-xl">
            Incoming viewing requests and property questions submitted via Customer AI. Assign to licensed sales agents.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl px-3.5 py-2 text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#D4A24C]/50 cursor-pointer backdrop-blur-sm"
            >
              <option value="all" className="bg-[#2E0D25] text-white">All Statuses</option>
              <option value="new" className="bg-[#2E0D25] text-white">New (Uncontacted)</option>
              <option value="contacted" className="bg-[#2E0D25] text-white">Contacted</option>
              <option value="viewing_scheduled" className="bg-[#2E0D25] text-white">Viewing Scheduled</option>
              <option value="closed" className="bg-[#2E0D25] text-white">Closed</option>
            </select>
          </div>
        </div>
      </div>

      {/* List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((enq) => (
          <div
            key={enq.enquiry_id}
            className="p-5 rounded-2xl bg-white border border-[#EDE3EA] space-y-3.5 hover:border-[#D4A24C]/60 hover:shadow-md transition-all shadow-sm"
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#F3E6EE] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#2B0F22] text-sm">{enq.customer_name}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                      enq.enquiry_status === 'new'
                        ? 'bg-[#FBF3E0] border border-[#D4A24C]/40 text-[#B98A2E]'
                        : enq.enquiry_status === 'viewing_scheduled'
                        ? 'bg-emerald-50 border border-emerald-300 text-emerald-700'
                        : 'bg-[#FAF7F9] border border-[#EDE3EA] text-[#6B5563]'
                    }`}
                  >
                    {enq.enquiry_status.replace('_', ' ')}
                  </span>
                </div>
                <div className="text-[11px] text-[#6B5563] flex items-center gap-2 mt-1">
                  <span className="font-mono text-[#2B0F22] font-medium">{enq.customer_phone}</span>
                  {enq.customer_email && <span>• {enq.customer_email}</span>}
                </div>
              </div>

              <span className="text-[10px] text-[#9A8794] font-mono bg-[#FAF7F9] px-2 py-0.5 rounded-md border border-[#EDE3EA]">
                {enq.created_at.split('T')[0]}
              </span>
            </div>

            {/* Request Details */}
            <div className="p-3.5 rounded-xl bg-[#FAF7F9] border border-[#EDE3EA] text-xs space-y-2">
              <div className="font-semibold text-[#B98A2E] flex items-center justify-between text-[11px]">
                <span className="uppercase tracking-wider">Type: {enq.enquiry_type.replace('_', ' ')}</span>
                <span className="text-[#9A8794] font-normal lowercase">
                  via {enq.preferred_contact_method || 'WhatsApp'}
                </span>
              </div>
              <p className="text-[#2B0F22] text-xs leading-relaxed italic bg-white p-2.5 rounded-lg border border-[#EDE3EA]">
                "{enq.message}"
              </p>
              {enq.preferred_viewing_date && (
                <div className="flex items-center gap-2 text-[11px] text-[#B98A2E] pt-1 font-semibold">
                  <Calendar className="w-3.5 h-3.5 text-[#D4A24C]" />
                  <span>Viewing Date: {enq.preferred_viewing_date} at {enq.preferred_viewing_time || '14:00'}</span>
                </div>
              )}
            </div>

            {/* Assignment & Status Controls */}
            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-[11px] text-[#6B5563]">
                Agent: <span className="text-[#2B0F22] font-semibold">{enq.assigned_agent || 'Unassigned'}</span>
              </span>

              <div className="flex items-center gap-1.5">
                {enq.enquiry_status === 'new' && (
                  <button
                    onClick={() => handleUpdateStatus(enq.enquiry_id, 'contacted')}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#D4A24C] to-[#B98A2E] hover:brightness-105 text-[#2E0D25] font-bold text-xs cursor-pointer shadow-sm transition-all"
                  >
                    Mark Contacted
                  </button>
                )}
                {enq.enquiry_status !== 'viewing_scheduled' && enq.preferred_viewing_date && (
                  <button
                    onClick={() => handleUpdateStatus(enq.enquiry_id, 'viewing_scheduled')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs cursor-pointer transition-colors shadow-sm"
                  >
                    Confirm Viewing
                  </button>
                )}
                {enq.enquiry_status !== 'closed' && (
                  <button
                    onClick={() => handleUpdateStatus(enq.enquiry_id, 'closed')}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#FAF7F9] border border-[#EDE3EA] text-[#6B5563] hover:text-[#2B0F22] font-medium text-xs cursor-pointer transition-colors"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-full p-8 text-center bg-white rounded-2xl border border-[#EDE3EA] text-sm text-[#9A8794]">
            No customer enquiries match the selected filter.
          </div>
        )}
      </div>
    </div>
  );
};
