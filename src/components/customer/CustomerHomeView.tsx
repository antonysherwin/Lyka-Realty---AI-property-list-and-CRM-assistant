import React, { useState, useEffect, useMemo } from 'react';
import {
  PropertyRecord,
  ProjectRecord,
  PackageRecord,
  CustomerMatchCriteria,
  PropertyRecommendationResult,
} from '../../types/property';
import { PropertyService } from '../../services/PropertyService';
import { CustomerAIService } from '../../services/CustomerAIService';
import { CustomerNavbar } from './CustomerNavbar';
import { CustomerHero } from './CustomerHero';
import { PriceDiscoveryBar, PRICE_TIERS, PriceTierFilter } from './PriceDiscoveryBar';
import { WhyChooseLykaSection } from './WhyChooseLykaSection';
import { WhatsAppButton } from '../common/WhatsAppButton';
import { PropertyCard } from './PropertyCard';
import { PropertyDetailsModal } from './PropertyDetailsModal';
import { PropertyComparisonModal } from './PropertyComparisonModal';
import { EnquiryModal } from './EnquiryModal';
import {
  Sparkles,
  Scale,
  MessageSquare,
  PhoneCall,
  SlidersHorizontal,
  RotateCcw,
  ShieldCheck,
  Building,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface CustomerHomeViewProps {
  onOpenAdmin: () => void;
  themeMode?: 'dark' | 'light';
  onToggleTheme?: (theme: 'dark' | 'light') => void;
  // Global AI Advisor state, owned by App so the widget can float over all pages
  isAdvisorDrawerOpen: boolean;
  onCloseAdvisor: () => void;
  onOpenAdvisor: (voiceMode: boolean) => void;
  advisorInitialVoice: boolean;
  criteria: CustomerMatchCriteria;
  onCriteriaChange: (c: CustomerMatchCriteria) => void;
  registerAdvisorHandlers?: (handlers: {
    onSelectProperty: (prop: PropertyRecord) => void;
    onCriteriaChange: (c: CustomerMatchCriteria) => void;
  } | null) => void;
}

export const CustomerHomeView: React.FC<CustomerHomeViewProps> = ({
  onOpenAdmin,
  themeMode,
  onToggleTheme,
  isAdvisorDrawerOpen,
  onCloseAdvisor,
  onOpenAdvisor,
  advisorInitialVoice,
  criteria,
  onCriteriaChange,
  registerAdvisorHandlers,
}) => {
  // Inventory state
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Search & Filtering state
  const [activeTier, setActiveTier] = useState<string>('all');
  const [completionFilter, setCompletionFilter] = useState<'all' | 'ready' | 'off-plan'>('all');
  const [activeLanguage, setActiveLanguage] = useState('en');
  const [recommendations, setRecommendations] = useState<PropertyRecommendationResult[]>([]);
  const [lastQueryExplanation, setLastQueryExplanation] = useState<string | null>(null);

  // Modals & Panels state
  const [selectedPropertyDetails, setSelectedPropertyDetails] = useState<PropertyRecord | null>(null);
  const [comparedProperties, setComparedProperties] = useState<PropertyRecord[]>([]);
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState(false);
  const [enquiryModalData, setEnquiryModalData] = useState<{
    property: PropertyRecord | null;
    mode: 'viewing' | 'enquiry';
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  // Bridge the globally-rendered advisor drawer back into this view's results & detail modal
  useEffect(() => {
    registerAdvisorHandlers?.({
      onSelectProperty: setSelectedPropertyDetails,
      onCriteriaChange: (newCriteria) => {
        onCriteriaChange(newCriteria);
        setActiveTier('all');
        PropertyService.match(newCriteria).then(setRecommendations);
      },
    });
    return () => registerAdvisorHandlers?.(null);
  }, [registerAdvisorHandlers]);

  // Load Inventory Data
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const [props, projs, pkgs] = await Promise.all([
          PropertyService.getProperties(),
          PropertyService.getProjects(),
          PropertyService.getPackages(),
        ]);
        setProperties(props);
        setProjects(projs);
        setPackages(pkgs);

        // Run initial matching against current global criteria
        const initialMatches = await PropertyService.match(criteria);
        setRecommendations(initialMatches);
      } catch (err) {
        console.warn('Failed to load properties:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  // Compute counts for each price tier
  const countsByTier = useMemo(() => {
    const counts: Record<string, number> = { all: properties.length };
    PRICE_TIERS.forEach((tier) => {
      if (tier.id === 'all') return;
      const filtered = properties.filter((p) => {
        if (tier.min && p.price < tier.min) return false;
        if (tier.max && p.price > tier.max) return false;
        return true;
      });
      counts[tier.id] = filtered.length;
    });
    return counts;
  }, [properties]);

  // Handle Natural Language Search from Hero
  const handleSearch = async (queryText: string) => {
    setIsLoading(true);
    try {
      const result = await CustomerAIService.processCustomerQuery(queryText, criteria);
      onCriteriaChange(result.criteria);
      setRecommendations(result.recommendations);
      setLastQueryExplanation(result.reply);

      // If user queried a specific price band, sync tier selector
      if (result.criteria.budget_max) {
        if (result.criteria.budget_max <= 1000000) setActiveTier('affordable');
        else if (result.criteria.budget_max <= 2000000) setActiveTier('mid-range');
        else if (result.criteria.budget_max <= 5000000) setActiveTier('premium');
        else if (result.criteria.budget_max <= 15000000) setActiveTier('luxury');
        else setActiveTier('ultra-luxury');
      }

      showToast(`Showing ${result.recommendations.length} verified recommendations for your request.`);
    } catch (e) {
      console.warn('Search error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter recommendations based on active price tier & completion status
  const displayedRecommendations = useMemo(() => {
    let list = recommendations;

    // Filter by price tier if specific tier selected
    if (activeTier !== 'all') {
      const tierObj = PRICE_TIERS.find((t) => t.id === activeTier);
      if (tierObj) {
        list = list.filter((item) => {
          if (tierObj.min && item.property.price < tierObj.min) return false;
          if (tierObj.max && item.property.price > tierObj.max) return false;
          return true;
        });
      }
    }

    // Filter by completion status
    if (completionFilter !== 'all') {
      list = list.filter((item) => item.property.completion_status === completionFilter);
    }

    return list;
  }, [recommendations, activeTier, completionFilter]);

  // Toggle Property Comparison
  const handleToggleCompare = (property: PropertyRecord) => {
    setComparedProperties((prev) => {
      const exists = prev.some((p) => p.property_id === property.property_id);
      if (exists) {
        return prev.filter((p) => p.property_id !== property.property_id);
      }
      if (prev.length >= 4) {
        showToast('You can compare a maximum of 4 properties at once.');
        return prev;
      }
      return [...prev, property];
    });
  };

  // Reset all filters
  const handleResetFilters = async () => {
    onCriteriaChange({});
    setActiveTier('all');
    setCompletionFilter('all');
    setLastQueryExplanation(null);
    const resetMatches = await PropertyService.match({});
    setRecommendations(resetMatches);
    showToast('Search criteria reset to all inventory.');
  };

  return (
    <div className="min-h-screen bg-[#3e132e] text-[#E5D7E0] flex flex-col font-sans selection:bg-[#E5BA73]/30 selection:text-[#E5BA73]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-4 z-50 bg-[#340e26] border border-[#E5BA73]/80 text-[#E5BA73] text-xs font-semibold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-top duration-200">
          <Sparkles className="w-4 h-4 text-[#E5BA73]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navbar matching reference design */}
      <CustomerNavbar
        onOpenAdmin={onOpenAdmin}
        activeLanguage={activeLanguage}
        onLanguageChange={setActiveLanguage}
        onOpenChat={() => onOpenAdvisor(false)}
        onOpenVoice={() => onOpenAdvisor(true)}
        onBookCall={() => onOpenAdvisor(true)}
        themeMode={themeMode}
        onToggleTheme={onToggleTheme}
      />

      {/* AI Discovery Search Section */}
      <CustomerHero
        onSearch={handleSearch}
        onOpenVoice={() => onOpenAdvisor(true)}
        onOpenChat={() => onOpenAdvisor(false)}
        isLoading={isLoading}
      />

      {/* Price Discovery & Category Bar */}
      <PriceDiscoveryBar
        activeTier={activeTier}
        onSelectTier={(tier: PriceTierFilter) => setActiveTier(tier.id)}
        countsByTier={countsByTier}
        completionFilter={completionFilter}
        onCompletionFilterChange={setCompletionFilter}
      />

      {/* Main Catalog Viewport */}
      <main id="property-catalog-section" className="flex-1 max-w-7xl mx-auto w-full px-4 lg:px-8 py-8 space-y-6">
        {/* Active Search & Explanation Banner (if present) */}
        {lastQueryExplanation && (
          <div className="p-4 rounded-2xl bg-[#28082a] border border-[#591652] shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in duration-200">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-[#3f0f3c] text-[#f3cf7a] flex-shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#f3cf7a] flex items-center gap-1.5">
                  <span>AI Advisor Explanation</span>
                  <span className="text-[10px] text-amber-200/50">• Grounded in active database</span>
                </div>
                <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed font-light">
                  {lastQueryExplanation}
                </p>
              </div>
            </div>

            <button
              onClick={handleResetFilters}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#360b33] hover:bg-[#481144] border border-[#591652] text-xs text-amber-200/80 hover:text-white transition-all cursor-pointer whitespace-nowrap self-end sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        )}

        {/* Results Count & Filter Status Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#3b0d38] pb-3 text-xs">
          <div className="flex items-center gap-2">
            <h2 className="font-serif font-bold text-lg text-white">
              {activeTier === 'all'
                ? 'Available Properties'
                : `${PRICE_TIERS.find((t) => t.id === activeTier)?.label} Collection`}
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-[#350c33] border border-[#52174d] text-amber-200 text-[11px] font-semibold">
              {displayedRecommendations.length} {displayedRecommendations.length === 1 ? 'property' : 'properties'}
            </span>
          </div>

          <div className="flex items-center gap-2 text-amber-200/60 text-[11px]">
            <span>Ranked by Transparent Match Scoring (Max 100 pts)</span>
          </div>
        </div>

        {/* Property Cards Grid */}
        {isLoading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-10 h-10 border-2 border-[#d4af37] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-amber-200/60">Searching verified real estate inventory...</p>
          </div>
        ) : displayedRecommendations.length === 0 ? (
          <div className="py-16 text-center rounded-3xl bg-[#200523] border border-[#481244] p-8 space-y-4">
            <AlertCircle className="w-10 h-10 text-amber-400 mx-auto opacity-75" />
            <h3 className="font-serif text-lg font-bold text-white">No Exact Matching Properties Found</h3>
            <p className="text-xs text-amber-100/70 max-w-md mx-auto leading-relaxed">
              We could not find active properties that strictly match all current criteria in this category. We never invent listings. Would you like to adjust your budget or explore another community?
            </p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b38f2a] text-[#1a041f] text-xs font-bold shadow-md cursor-pointer"
              >
                View All Available Properties
              </button>
              <button
                onClick={() => onOpenAdvisor(false)}
                className="px-4 py-2 rounded-xl bg-[#360b33] border border-[#52164f] text-[#f3cf7a] text-xs font-semibold cursor-pointer"
              >
                Ask AI Advisor for Alternatives
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedRecommendations.map((item) => (
              <PropertyCard
                key={item.property.property_id}
                property={item.property}
                project={item.project}
                pkg={item.package}
                scoreBreakdown={item.scoreBreakdown}
                rank={item.rank}
                isCompared={comparedProperties.some((p) => p.property_id === item.property.property_id)}
                onToggleCompare={handleToggleCompare}
                onViewDetails={(prop) => setSelectedPropertyDetails(prop)}
                onRequestViewing={(prop) => setEnquiryModalData({ property: prop, mode: 'viewing' })}
                onEnquire={(prop) => setEnquiryModalData({ property: prop, mode: 'enquiry' })}
              />
            ))}
          </div>
        )}
      </main>

      {/* Why Choose Lyka Section positioned after Available Properties */}
      <WhyChooseLykaSection
        onBookCall={() => onOpenAdvisor(true)}
        onWhyLyka={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Floating Property Comparison Bar (if 1+ properties selected) */}
      {comparedProperties.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#250727] border-2 border-[#d4af37] px-5 py-3 rounded-2xl shadow-2xl shadow-black/80 flex items-center gap-4 animate-in slide-in-from-bottom duration-200">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#f3cf7a]" />
            <span className="text-xs font-bold text-white">
              {comparedProperties.length} {comparedProperties.length === 1 ? 'Property' : 'Properties'} in Compare
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsComparisonModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b38f2a] text-[#19041d] text-xs font-bold shadow-md cursor-pointer hover:brightness-110"
            >
              Compare Side-by-Side
            </button>
            <button
              onClick={() => setComparedProperties([])}
              className="px-2.5 py-2 rounded-xl bg-[#390c37] text-amber-200/70 hover:text-white text-xs cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Floating WhatsApp Action matching reference screenshot */}
      <WhatsAppButton />

      {/* Modals & Slide-out Drawers */}
      {selectedPropertyDetails && (
        <PropertyDetailsModal
          property={selectedPropertyDetails}
          project={projects.find((p) => p.project_id === selectedPropertyDetails.project_id)}
          pkg={packages.find((pkg) => pkg.package_id === selectedPropertyDetails.package_id)}
          onClose={() => setSelectedPropertyDetails(null)}
          onRequestViewing={(prop) => setEnquiryModalData({ property: prop, mode: 'viewing' })}
          onEnquire={(prop) => setEnquiryModalData({ property: prop, mode: 'enquiry' })}
        />
      )}

      {isComparisonModalOpen && (
        <PropertyComparisonModal
          properties={comparedProperties}
          onClose={() => setIsComparisonModalOpen(false)}
          onRemoveFromCompare={(id) =>
            setComparedProperties((prev) => prev.filter((p) => p.property_id !== id))
          }
          onRequestViewing={(prop) => setEnquiryModalData({ property: prop, mode: 'viewing' })}
          onEnquire={(prop) => setEnquiryModalData({ property: prop, mode: 'enquiry' })}
        />
      )}

      {enquiryModalData && (
        <EnquiryModal
          property={enquiryModalData.property}
          mode={enquiryModalData.mode}
          onClose={() => setEnquiryModalData(null)}
          onSuccess={(msg) => showToast(msg)}
        />
      )}

      {/* Footer */}
      <footer className="mt-auto border-t border-[#521b3f] bg-[#340e26] py-10 px-4 lg:px-8 text-xs text-[#C4B2BE]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-serif font-bold text-white text-base">LYKA REALTY</span>
            <span>•</span>
            <span>Verified Dubai Real Estate &amp; CRM Platform</span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span>Dubai, United Arab Emirates</span>
            <span>•</span>
            <button onClick={onOpenAdmin} className="text-[#E5BA73] hover:underline cursor-pointer font-medium">
              Staff Portal Login
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
