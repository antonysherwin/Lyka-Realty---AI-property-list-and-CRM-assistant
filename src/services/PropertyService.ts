import {
  PropertyRecord,
  ProjectRecord,
  PackageRecord,
  PaymentPlanRecord,
  CustomerMatchCriteria,
  PropertyRecommendationResult,
} from '../types/property';
import {
  INITIAL_PROJECTS,
  INITIAL_PROPERTIES,
  INITIAL_PACKAGES,
  INITIAL_PAYMENT_PLANS,
} from './sampleInventory';
import { PropertyMatchingService } from './PropertyMatchingService';

const STORAGE_KEYS = {
  PROPERTIES: 'lyka_properties_v1',
  PROJECTS: 'lyka_projects_v1',
  PACKAGES: 'lyka_packages_v1',
  PAYMENT_PLANS: 'lyka_plans_v1',
};

// High-speed in-memory cache for sub-millisecond matching
let cachedProperties: PropertyRecord[] | null = null;
let cachedProjects: ProjectRecord[] | null = null;
let cachedPackages: PackageRecord[] | null = null;
let cachedPaymentPlans: PaymentPlanRecord[] | null = null;

function getLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function setLocal<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.warn(`LocalStorage write error [${key}]:`, e);
  }
}

export const PropertyService = {
  // --- PROPERTIES ---
  async getProperties(): Promise<PropertyRecord[]> {
    if (cachedProperties && cachedProperties.length > 0) {
      return cachedProperties;
    }
    const local = getLocal<PropertyRecord[]>(STORAGE_KEYS.PROPERTIES, INITIAL_PROPERTIES);
    cachedProperties = local;

    // Background sync with server if available without blocking callers
    fetch('/api/properties')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          cachedProperties = data;
          setLocal(STORAGE_KEYS.PROPERTIES, data);
        }
      })
      .catch(() => {});

    return cachedProperties;
  },

  async saveProperty(property: PropertyRecord): Promise<PropertyRecord> {
    try {
      const res = await fetch('/api/properties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(property),
      });
      if (res.ok) {
        const saved = await res.json();
        this.updateLocalProperty(saved);
        return saved;
      }
    } catch (e) {
      console.warn('Server save failed, saving locally:', e);
    }
    this.updateLocalProperty(property);
    return property;
  },

  async updateProperty(propertyId: string, updates: Partial<PropertyRecord>): Promise<PropertyRecord | null> {
    try {
      const res = await fetch(`/api/properties/${propertyId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        const updated = await res.json();
        this.updateLocalProperty(updated);
        return updated;
      }
    } catch (e) {
      console.warn('Server update failed, updating locally:', e);
    }

    const current = getLocal<PropertyRecord[]>(STORAGE_KEYS.PROPERTIES, INITIAL_PROPERTIES);
    const idx = current.findIndex((p) => p.property_id === propertyId);
    if (idx === -1) return null;
    current[idx] = { ...current[idx], ...updates, updated_at: new Date().toISOString() };
    setLocal(STORAGE_KEYS.PROPERTIES, current);
    return current[idx];
  },

  updateLocalProperty(prop: PropertyRecord) {
    const list = getLocal<PropertyRecord[]>(STORAGE_KEYS.PROPERTIES, INITIAL_PROPERTIES);
    const idx = list.findIndex((p) => p.property_id === prop.property_id);
    if (idx >= 0) {
      list[idx] = prop;
    } else {
      list.unshift(prop);
    }
    setLocal(STORAGE_KEYS.PROPERTIES, list);
    cachedProperties = list;
  },

  // --- PROJECTS ---
  async getProjects(): Promise<ProjectRecord[]> {
    if (cachedProjects && cachedProjects.length > 0) {
      return cachedProjects;
    }
    const local = getLocal<ProjectRecord[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
    cachedProjects = local;

    fetch('/api/projects')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          cachedProjects = data;
          setLocal(STORAGE_KEYS.PROJECTS, data);
        }
      })
      .catch(() => {});

    return cachedProjects;
  },

  // --- PACKAGES ---
  async getPackages(): Promise<PackageRecord[]> {
    if (cachedPackages && cachedPackages.length > 0) {
      return cachedPackages;
    }
    const local = getLocal<PackageRecord[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
    cachedPackages = local;

    fetch('/api/packages')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          cachedPackages = data;
          setLocal(STORAGE_KEYS.PACKAGES, data);
        }
      })
      .catch(() => {});

    return cachedPackages;
  },

  async updatePackage(packageId: string, updates: Partial<PackageRecord>): Promise<PackageRecord | null> {
    try {
      const res = await fetch(`/api/packages/${packageId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        const updated = await res.json();
        return updated;
      }
    } catch {}

    const list = getLocal<PackageRecord[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
    const idx = list.findIndex((pkg) => pkg.package_id === packageId);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...updates, updated_at: new Date().toISOString() };
    setLocal(STORAGE_KEYS.PACKAGES, list);
    cachedPackages = list;
    return list[idx];
  },

  // --- PAYMENT PLANS ---
  async getPaymentPlans(): Promise<PaymentPlanRecord[]> {
    if (cachedPaymentPlans && cachedPaymentPlans.length > 0) {
      return cachedPaymentPlans;
    }
    cachedPaymentPlans = getLocal<PaymentPlanRecord[]>(STORAGE_KEYS.PAYMENT_PLANS, INITIAL_PAYMENT_PLANS);
    return cachedPaymentPlans;
  },

  // --- MATCHING ---
  async match(criteria: CustomerMatchCriteria): Promise<PropertyRecommendationResult[]> {
    const [properties, projects, packages] = await Promise.all([
      this.getProperties(),
      this.getProjects(),
      this.getPackages(),
    ]);

    return PropertyMatchingService.matchProperties(properties, criteria, projects, packages);
  },

  // --- RESET TO PRISTINE SAMPLE ---
  resetToSampleData() {
    cachedProperties = INITIAL_PROPERTIES;
    cachedProjects = INITIAL_PROJECTS;
    cachedPackages = INITIAL_PACKAGES;
    cachedPaymentPlans = INITIAL_PAYMENT_PLANS;
    setLocal(STORAGE_KEYS.PROPERTIES, INITIAL_PROPERTIES);
    setLocal(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
    setLocal(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
    setLocal(STORAGE_KEYS.PAYMENT_PLANS, INITIAL_PAYMENT_PLANS);
  },
};
