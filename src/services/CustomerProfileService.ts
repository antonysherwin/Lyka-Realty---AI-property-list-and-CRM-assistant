import { CustomerProfileRecord, CustomerMatchCriteria } from '../types/property';

const PROFILE_KEY = 'lyka_customer_profiles_v1';
const CURRENT_CUSTOMER_SESSION_KEY = 'lyka_current_customer_session';

const INITIAL_PROFILES: CustomerProfileRecord[] = [
  {
    customer_id: 'cust-1001',
    name: 'Arun Kumar',
    phone: '+971 50 123 4567',
    email: 'arun.k@example.com',
    preferred_language: 'en',
    preferred_contact_method: 'phone',
    budget_min: 1500000,
    budget_max: 2000000,
    preferred_currency: 'AED',
    preferred_locations: ['Dubai Marina', 'Downtown Dubai'],
    preferred_property_types: ['apartment'],
    preferred_bedrooms: [2],
    purchase_purpose: 'own_use',
    preferred_completion_status: 'ready',
    must_have_amenities: ['Balcony', 'Covered Parking', 'Swimming Pool'],
    consent_status: true,
    do_not_call: false,
    profile_source: 'Authorized Outbound Qualification Call',
    created_at: '2026-10-04T11:20:00Z',
    updated_at: '2026-10-06T14:30:00Z',
  },
  {
    customer_id: 'cust-1002',
    name: 'Fatima Al-Mansoor',
    phone: '+971 55 987 6543',
    email: 'fatima.m@example.ae',
    preferred_language: 'en',
    preferred_contact_method: 'whatsapp',
    budget_min: 2500000,
    budget_max: 3500000,
    preferred_currency: 'AED',
    preferred_locations: ['Business Bay', 'Downtown Dubai', 'Dubai Creek Harbour'],
    preferred_property_types: ['apartment'],
    preferred_bedrooms: [2, 3],
    purchase_purpose: 'investment',
    investment_preferences: {
      target_roi_percentage: 8.5,
      rental_yield_preference: true,
    },
    consent_status: true,
    do_not_call: false,
    profile_source: 'Authorized Outbound Qualification Call',
    created_at: '2026-10-04T12:05:00Z',
    updated_at: '2026-10-06T15:00:00Z',
  },
];

function getStoredProfiles(): CustomerProfileRecord[] {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return INITIAL_PROFILES;
    return JSON.parse(raw);
  } catch {
    return INITIAL_PROFILES;
  }
}

function saveStoredProfiles(profiles: CustomerProfileRecord[]): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profiles));
  } catch (e) {
    console.warn('Profile save error:', e);
  }
}

export const CustomerProfileService = {
  getProfiles(): CustomerProfileRecord[] {
    return getStoredProfiles();
  },

  getCurrentSessionCustomer(): CustomerProfileRecord | null {
    try {
      const raw = localStorage.getItem(CURRENT_CUSTOMER_SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  setCurrentSessionCustomer(customer: CustomerProfileRecord | null): void {
    if (!customer) {
      localStorage.removeItem(CURRENT_CUSTOMER_SESSION_KEY);
    } else {
      localStorage.setItem(CURRENT_CUSTOMER_SESSION_KEY, JSON.stringify(customer));
    }
  },

  findCustomerByPhone(phone: string): CustomerProfileRecord | null {
    const clean = phone.replace(/\D/g, '');
    const profiles = getStoredProfiles();
    return profiles.find((p) => p.phone.replace(/\D/g, '').endsWith(clean.slice(-7))) || null;
  },

  upsertProfileFromLead(
    leadId: string,
    leadName: string,
    leadPhone: string,
    criteria: CustomerMatchCriteria,
    purpose?: 'own_use' | 'investment' | 'exploring'
  ): CustomerProfileRecord {
    const profiles = getStoredProfiles();
    let existing = profiles.find(
      (p) => p.phone.replace(/\D/g, '') === leadPhone.replace(/\D/g, '')
    );

    if (existing) {
      existing.budget_min = criteria.budget_min || existing.budget_min;
      existing.budget_max = criteria.budget_max || existing.budget_max;
      if (criteria.locations && criteria.locations.length > 0) {
        existing.preferred_locations = criteria.locations;
      }
      if (criteria.bedrooms && criteria.bedrooms.length > 0) {
        existing.preferred_bedrooms = criteria.bedrooms;
      }
      if (criteria.property_types && criteria.property_types.length > 0) {
        existing.preferred_property_types = criteria.property_types;
      }
      if (purpose) {
        existing.purchase_purpose = purpose;
      }
      existing.updated_at = new Date().toISOString();
      saveStoredProfiles(profiles);
      return existing;
    }

    const newProfile: CustomerProfileRecord = {
      customer_id: 'cust-' + Date.now(),
      name: leadName || 'Valued Customer',
      phone: leadPhone,
      budget_min: criteria.budget_min,
      budget_max: criteria.budget_max,
      preferred_currency: 'AED',
      preferred_locations: criteria.locations,
      preferred_bedrooms: criteria.bedrooms,
      preferred_property_types: criteria.property_types,
      purchase_purpose: purpose || 'own_use',
      consent_status: true,
      do_not_call: false,
      profile_source: `Staff Call #${leadId}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    profiles.unshift(newProfile);
    saveStoredProfiles(profiles);
    return newProfile;
  },

  saveProfile(profile: CustomerProfileRecord): CustomerProfileRecord {
    const profiles = getStoredProfiles();
    const idx = profiles.findIndex((p) => p.customer_id === profile.customer_id);
    if (idx >= 0) {
      profiles[idx] = { ...profile, updated_at: new Date().toISOString() };
    } else {
      profiles.unshift(profile);
    }
    saveStoredProfiles(profiles);
    return profile;
  },
};
