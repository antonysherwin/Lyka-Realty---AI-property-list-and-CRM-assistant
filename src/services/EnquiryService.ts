import { EnquiryRecord } from '../types/property';

const ENQUIRIES_KEY = 'lyka_enquiries_v1';

const INITIAL_ENQUIRIES: EnquiryRecord[] = [
  {
    enquiry_id: 'enq-101',
    customer_id: 'cust-1001',
    customer_name: 'Arun Kumar',
    customer_phone: '+971 50 123 4567',
    customer_email: 'arun.k@example.com',
    property_id: 'prop-201',
    package_id: 'pkg-mid-02',
    enquiry_type: 'viewing_request',
    message: 'I would like to schedule an in-person viewing for the 2-bedroom Marina Cove apartment this weekend.',
    preferred_viewing_date: '2026-10-11',
    preferred_viewing_time: '14:00',
    preferred_contact_method: 'phone',
    assigned_agent: 'Michael Sterling (Senior Waterfront Advisor)',
    enquiry_status: 'viewing_scheduled',
    consent_status: true,
    created_at: '2026-10-06T15:30:00Z',
    updated_at: '2026-10-06T16:00:00Z',
  },
  {
    enquiry_id: 'enq-102',
    customer_id: 'cust-1002',
    customer_name: 'Fatima Al-Mansoor',
    customer_phone: '+971 55 987 6543',
    customer_email: 'fatima.m@example.ae',
    property_id: 'prop-301',
    package_id: 'pkg-prem-03',
    enquiry_type: 'investment_plan',
    message: 'Please send detailed cash flow projections and 70/30 milestone breakdown for Creek Gate Waterfront.',
    preferred_contact_method: 'whatsapp',
    assigned_agent: 'Layla Al-Sayed (Head of Investments)',
    enquiry_status: 'contacted',
    consent_status: true,
    created_at: '2026-10-07T09:15:00Z',
    updated_at: '2026-10-07T10:00:00Z',
  },
];

function getStoredEnquiries(): EnquiryRecord[] {
  try {
    const raw = localStorage.getItem(ENQUIRIES_KEY);
    if (!raw) return INITIAL_ENQUIRIES;
    return JSON.parse(raw);
  } catch {
    return INITIAL_ENQUIRIES;
  }
}

function saveStoredEnquiries(enquiries: EnquiryRecord[]): void {
  try {
    localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(enquiries));
  } catch (e) {
    console.warn('Enquiry storage save error:', e);
  }
}

export const EnquiryService = {
  getEnquiries(): EnquiryRecord[] {
    return getStoredEnquiries();
  },

  createEnquiry(enquiry: Omit<EnquiryRecord, 'enquiry_id' | 'created_at' | 'updated_at'>): EnquiryRecord {
    const list = getStoredEnquiries();
    const newEnquiry: EnquiryRecord = {
      ...enquiry,
      enquiry_id: 'enq-' + Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    list.unshift(newEnquiry);
    saveStoredEnquiries(list);

    // Also push to server if available
    try {
      fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEnquiry),
      }).catch(() => {});
    } catch {}

    return newEnquiry;
  },

  updateEnquiryStatus(
    enquiryId: string,
    status: EnquiryRecord['enquiry_status'],
    assignedAgent?: string
  ): EnquiryRecord | null {
    const list = getStoredEnquiries();
    const idx = list.findIndex((e) => e.enquiry_id === enquiryId);
    if (idx === -1) return null;

    list[idx].enquiry_status = status;
    if (assignedAgent) list[idx].assigned_agent = assignedAgent;
    list[idx].updated_at = new Date().toISOString();
    saveStoredEnquiries(list);
    return list[idx];
  },
};
