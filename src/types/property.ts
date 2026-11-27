export type PropertyType =
  | 'studio'
  | 'apartment'
  | 'townhouse'
  | 'villa'
  | 'penthouse'
  | 'duplex'
  | 'commercial';

export type CompletionStatus = 'ready' | 'off-plan' | 'under-construction';
export type AvailabilityStatus = 'available' | 'reserved' | 'sold' | 'off-market';
export type VerificationStatus = 'verified' | 'sample' | 'pending' | 'unverified';
export type PackageCategory = 'affordable' | 'mid-range' | 'premium' | 'luxury' | 'ultra-luxury';

export interface ProjectRecord {
  project_id: string;
  project_name: string;
  developer: string;
  city: string;
  community: string;
  country: string;
  latitude?: number;
  longitude?: number;
  project_status: CompletionStatus;
  description: string;
  amenities: string[];
  completion_date?: string;
  handover_date?: string;
  images: string[];
  source: string;
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

export interface PropertyRecord {
  property_id: string;
  project_id: string;
  package_id?: string;
  unit_number?: string;
  property_type: PropertyType;
  bedrooms: number; // 0 = studio
  bathrooms: number;
  area_sqft: number;
  price: number;
  currency: string;
  city: string;
  community: string;
  address: string;
  furnishing_status: 'unfurnished' | 'semi-furnished' | 'fully-furnished';
  availability_status: AvailabilityStatus;
  completion_status: CompletionStatus;
  handover_date?: string;
  amenities: string[];
  parking: number;
  balcony: boolean;
  view?: string;
  floor?: string;
  payment_plan_id?: string;
  images: string[];
  description: string;
  is_sample: boolean;
  verification_status: VerificationStatus;
  last_verified_at: string;
  created_at: string;
  updated_at: string;
}

export interface PackageRecord {
  package_id: string;
  package_name: string;
  project_id: string;
  developer: string;
  package_category: PackageCategory;
  description: string;
  min_price: number;
  max_price: number;
  currency: string;
  property_types: PropertyType[];
  bedroom_options: number[];
  communities: string[];
  buyer_personas: string[];
  investment_or_residential: 'residential' | 'investment' | 'both';
  payment_plan: string;
  down_payment: string;
  installment_schedule: string;
  handover_date?: string;
  included_benefits: string[];
  amenities: string[];
  eligibility_requirements: string[];
  availability_status: 'active' | 'limited' | 'sold-out' | 'inactive';
  valid_from: string;
  valid_until?: string;
  source: string;
  verification_status: VerificationStatus;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaymentPlanRecord {
  payment_plan_id: string;
  package_id?: string;
  currency: string;
  down_payment_percentage: number;
  installment_schedule: string;
  payment_milestones: Array<{
    milestone: string;
    percentage: number;
    due_date?: string;
  }>;
  fees: string[];
  source: string;
  verification_status: VerificationStatus;
  updated_at: string;
}

export interface CustomerProfileRecord {
  customer_id: string;
  name: string;
  email?: string;
  phone: string;
  preferred_language?: string;
  preferred_contact_method?: 'whatsapp' | 'phone' | 'email';
  budget_min?: number;
  budget_max?: number;
  preferred_currency?: string;
  preferred_locations?: string[];
  preferred_property_types?: PropertyType[];
  preferred_bedrooms?: number[];
  purchase_purpose?: 'own_use' | 'investment' | 'exploring';
  investment_preferences?: {
    target_roi_percentage?: number;
    capital_growth_preference?: boolean;
    rental_yield_preference?: boolean;
  };
  preferred_completion_status?: CompletionStatus;
  preferred_handover_period?: string;
  must_have_amenities?: string[];
  excluded_requirements?: string[];
  flexible_preferences?: string[];
  consent_status: boolean;
  do_not_call: boolean;
  profile_source: string;
  created_at: string;
  updated_at: string;
}

export interface EnquiryRecord {
  enquiry_id: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  property_id?: string;
  package_id?: string;
  enquiry_type: 'viewing_request' | 'brochure' | 'callback' | 'investment_plan';
  message: string;
  preferred_viewing_date?: string;
  preferred_viewing_time?: string;
  preferred_contact_method?: 'whatsapp' | 'phone' | 'email';
  assigned_agent?: string;
  enquiry_status: 'new' | 'contacted' | 'viewing_scheduled' | 'closed';
  consent_status: boolean;
  created_at: string;
  updated_at: string;
}

export interface RecommendationRecord {
  recommendation_id: string;
  customer_id?: string;
  lead_id?: string;
  source_interface: 'customer_web' | 'staff_call' | 'staff_crm';
  customer_requirements: CustomerMatchCriteria;
  matched_property_ids: string[];
  matched_package_ids: string[];
  ranking_scores: Record<string, number>;
  matching_reasons: Record<string, string[]>;
  unmet_requirements: Record<string, string[]>;
  inventory_snapshot?: any;
  created_at: string;
}

export interface KnowledgeDocumentRecord {
  document_id: string;
  title: string;
  project_id?: string;
  document_type: 'brochure' | 'payment_guide' | 'developer_faq' | 'compliance_rule' | 'floorplan_spec';
  content: string;
  source: string;
  processing_status: 'ready' | 'processing' | 'indexed';
  access_permissions: string[];
  created_at: string;
  updated_at: string;
}

export interface CustomerMatchCriteria {
  budget_min?: number;
  budget_max?: number;
  budget_flexible?: boolean;
  locations?: string[];
  property_types?: PropertyType[];
  bedrooms?: number[];
  purpose?: 'own_use' | 'investment' | 'exploring';
  completion_status?: CompletionStatus;
  max_handover_year?: number;
  must_have_amenities?: string[];
  excluded_locations?: string[];
  payment_flexibility?: boolean;
}

export interface MatchScoreBreakdown {
  totalScore: number; // 0-100
  budgetFit: number; // max 30
  locationFit: number; // max 25
  propertyTypeAndBedsFit: number; // max 20
  completionAndHandoverFit: number; // max 10
  amenitiesFit: number; // max 10
  paymentPlanFit: number; // max 5
  isMandatoryMatch: boolean;
  matchingReasons: string[];
  unmetRequirements: string[];
}

export interface PropertyRecommendationResult {
  property: PropertyRecord;
  project?: ProjectRecord;
  package?: PackageRecord;
  scoreBreakdown: MatchScoreBreakdown;
  rank: number;
}
