import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  INITIAL_PROJECTS,
  INITIAL_PROPERTIES,
  INITIAL_PACKAGES,
  INITIAL_PAYMENT_PLANS,
  INITIAL_KNOWLEDGE_DOCUMENTS,
} from '../services/sampleInventory.js';
import {
  PropertyRecord,
  ProjectRecord,
  PackageRecord,
  PaymentPlanRecord,
  EnquiryRecord,
} from '../types/property.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.resolve(DATA_DIR, 'lyka_db.json');

interface DatabaseSchema {
  projects: ProjectRecord[];
  properties: PropertyRecord[];
  packages: PackageRecord[];
  payment_plans: PaymentPlanRecord[];
  enquiries: EnquiryRecord[];
  knowledge_documents: any[];
}

let dbCache: DatabaseSchema | null = null;

function ensureDb(): DatabaseSchema {
  if (dbCache) return dbCache;

  if (!fs.existsSync(DATA_DIR)) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    } catch {}
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      dbCache = JSON.parse(raw);
      if (dbCache && Array.isArray(dbCache.properties)) {
        return dbCache;
      }
    } catch (err) {
      console.warn('Failed to read db.json, re-initializing from baseline:', err);
    }
  }

  // Seed pristine database
  dbCache = {
    projects: INITIAL_PROJECTS,
    properties: INITIAL_PROPERTIES,
    packages: INITIAL_PACKAGES,
    payment_plans: INITIAL_PAYMENT_PLANS,
    enquiries: [
      {
        enquiry_id: 'enq-101',
        customer_id: 'cust-1001',
        customer_name: 'Arun Kumar',
        customer_phone: '+971 50 123 4567',
        customer_email: 'arun.k@example.com',
        property_id: 'prop-201',
        package_id: 'pkg-mid-02',
        enquiry_type: 'viewing_request',
        message: 'Requesting in-person viewing for Marina Cove 2-bed.',
        preferred_viewing_date: '2026-10-12',
        preferred_viewing_time: '14:00',
        preferred_contact_method: 'phone',
        assigned_agent: 'Michael Sterling',
        enquiry_status: 'viewing_scheduled',
        consent_status: true,
        created_at: '2026-10-06T15:30:00Z',
        updated_at: '2026-10-06T16:00:00Z',
      },
    ],
    knowledge_documents: INITIAL_KNOWLEDGE_DOCUMENTS,
  };

  saveDb();
  return dbCache;
}

function saveDb(): void {
  if (!dbCache) return;
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(dbCache, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Error saving lyka_db.json:', err);
  }
}

export const serverDb = {
  getProperties(): PropertyRecord[] {
    return ensureDb().properties;
  },

  saveProperty(prop: PropertyRecord): PropertyRecord {
    const db = ensureDb();
    const idx = db.properties.findIndex((p) => p.property_id === prop.property_id);
    if (idx >= 0) {
      db.properties[idx] = prop;
    } else {
      db.properties.unshift(prop);
    }
    saveDb();
    return prop;
  },

  updateProperty(id: string, updates: Partial<PropertyRecord>): PropertyRecord | null {
    const db = ensureDb();
    const idx = db.properties.findIndex((p) => p.property_id === id);
    if (idx === -1) return null;
    db.properties[idx] = { ...db.properties[idx], ...updates, updated_at: new Date().toISOString() };
    saveDb();
    return db.properties[idx];
  },

  getProjects(): ProjectRecord[] {
    return ensureDb().projects;
  },

  getPackages(): PackageRecord[] {
    return ensureDb().packages;
  },

  updatePackage(id: string, updates: Partial<PackageRecord>): PackageRecord | null {
    const db = ensureDb();
    const idx = db.packages.findIndex((p) => p.package_id === id);
    if (idx === -1) return null;
    db.packages[idx] = { ...db.packages[idx], ...updates, updated_at: new Date().toISOString() };
    saveDb();
    return db.packages[idx];
  },

  getEnquiries(): EnquiryRecord[] {
    return ensureDb().enquiries;
  },

  createEnquiry(enquiry: EnquiryRecord): EnquiryRecord {
    const db = ensureDb();
    db.enquiries.unshift(enquiry);
    saveDb();
    return enquiry;
  },

  updateEnquiry(id: string, updates: Partial<EnquiryRecord>): EnquiryRecord | null {
    const db = ensureDb();
    const idx = db.enquiries.findIndex((e) => e.enquiry_id === id);
    if (idx === -1) return null;
    db.enquiries[idx] = { ...db.enquiries[idx], ...updates, updated_at: new Date().toISOString() };
    saveDb();
    return db.enquiries[idx];
  },
};
