import React, { useState } from 'react';
import {
  PropertyRecord,
  ProjectRecord,
  PackageRecord,
  MatchScoreBreakdown,
} from '../../types/property';
import {
  Bed,
  Bath,
  Square,
  MapPin,
  Calendar,
  CheckCircle2,
  Sparkles,
  Scale,
  CalendarClock,
  Eye,
  MessageSquare,
  BadgeAlert,
  ShieldCheck,
} from 'lucide-react';

interface PropertyCardProps {
  property: PropertyRecord;
  project?: ProjectRecord;
  pkg?: PackageRecord;
  scoreBreakdown?: MatchScoreBreakdown;
  rank?: number;
  isCompared?: boolean;
  onToggleCompare: (prop: PropertyRecord) => void;
  onViewDetails: (prop: PropertyRecord) => void;
  onRequestViewing: (prop: PropertyRecord) => void;
  onEnquire: (prop: PropertyRecord) => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  project,
  pkg,
  scoreBreakdown,
  rank,
  isCompared,
  onToggleCompare,
  onViewDetails,
  onRequestViewing,
  onEnquire,
}) => {
  const [showScoreTooltip, setShowScoreTooltip] = useState(false);

  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('en-AE', {
      style: 'currency',
      currency: 'AED',
      maximumFractionDigits: 0,
    }).format(p);
  };

  const bedLabel =
    property.bedrooms === 0 ? 'Studio' : `${property.bedrooms} Bed${property.bedrooms > 1 ? 's' : ''}`;

  const isVerified = property.verification_status === 'verified';
  const score = scoreBreakdown?.totalScore ?? 85;

  return (
    <div className="group relative rounded-2xl bg-[#421431] border border-[#5b1e45] hover:border-[#E5BA73]/80 transition-all duration-300 shadow-xl overflow-hidden flex flex-col hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50">
      {/* Image Header with Badges */}
      <div className="relative h-56 sm:h-60 w-full overflow-hidden bg-[#2d0b21]">
        <img
          src={
            property.images[0] ||
            'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80'
          }
          alt={property.address}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#421431] via-transparent to-black/50" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          {/* Verification Status */}
          <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md bg-black/60 border border-white/20 text-white shadow-md">
            {isVerified ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">Verified Listing</span>
              </>
            ) : (
              <>
                <BadgeAlert className="w-3.5 h-3.5 text-[#E5BA73]" />
                <span className="text-[#E5BA73]">Sample Baseline</span>
              </>
            )}
          </div>

          {/* Match Score Badge */}
          {scoreBreakdown && (
            <div
              className="pointer-events-auto relative cursor-pointer"
              onMouseEnter={() => setShowScoreTooltip(true)}
              onMouseLeave={() => setShowScoreTooltip(false)}
            >
              <div className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold shadow-lg border backdrop-blur-md bg-[#E5BA73] text-[#2E0B22] border-[#f1d098]">
                <Sparkles className="w-3 h-3" />
                <span>{score}% Match</span>
                {rank && <span className="text-[10px] opacity-75">#{rank}</span>}
              </div>

              {/* Tooltip breakdown */}
              {showScoreTooltip && (
                <div className="absolute right-0 top-8 w-64 p-3 rounded-xl bg-[#340e26] border border-[#E5BA73]/60 shadow-2xl z-40 text-xs text-[#E5D7E0] animate-in fade-in zoom-in-95 duration-150">
                  <div className="font-bold text-[#E5BA73] mb-1.5 flex items-center justify-between border-b border-[#521b3f] pb-1">
                    <span>Match Breakdown</span>
                    <span>{score}/100 pts</span>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[#C4B2BE]">Budget Fit (max 30)</span>
                      <span className="font-semibold text-white">{scoreBreakdown.budgetFit} pts</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#C4B2BE]">Location Fit (max 25)</span>
                      <span className="font-semibold text-white">{scoreBreakdown.locationFit} pts</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#C4B2BE]">Type &amp; Beds (max 20)</span>
                      <span className="font-semibold text-white">{scoreBreakdown.propertyTypeAndBedsFit} pts</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#C4B2BE]">Completion (max 10)</span>
                      <span className="font-semibold text-white">{scoreBreakdown.completionAndHandoverFit} pts</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Handover & Completion Tag */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold backdrop-blur-md ${
              property.completion_status === 'ready'
                ? 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-300'
                : 'bg-[#5b1e45]/90 border border-[#E5BA73]/40 text-[#E5BA73]'
            }`}
          >
            {property.completion_status === 'ready'
              ? 'Ready to Move'
              : `Handover ${property.handover_date || 'Q4 2026'}`}
          </span>
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-medium backdrop-blur-md bg-black/60 text-[#E5D7E0] border border-white/10 uppercase tracking-wide">
            {property.property_type}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Price in Luxury Serif */}
          <div className="mb-2">
            <div className="text-2xl sm:text-[26px] font-serif font-bold text-[#E5BA73] tracking-tight">
              {formatPrice(property.price)}
            </div>
            <div className="text-[11px] text-[#C4B2BE] font-mono">
              AED {Math.round(property.price / (property.area_sqft || 1)).toLocaleString()} / sqft
            </div>
          </div>

          {/* Project & Community */}
          <h3 className="font-serif font-bold text-white text-base sm:text-lg tracking-tight mb-1 line-clamp-1 group-hover:text-[#E5BA73] transition-colors">
            {project?.project_name || property.address}
          </h3>

          <div className="flex items-center gap-1.5 text-xs text-[#D2C0CD] mb-3.5">
            <MapPin className="w-3.5 h-3.5 text-[#E5BA73] flex-shrink-0" />
            <span className="line-clamp-1">
              {property.community}, {property.city}
            </span>
          </div>

          {/* Specs Bar (Beds, Baths, Area) */}
          <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-xl bg-[#340e26] border border-[#521b3f] text-xs text-[#E5D7E0] mb-3.5">
            <div className="flex items-center gap-1.5">
              <Bed className="w-4 h-4 text-[#E5BA73]" />
              <span className="font-semibold">{bedLabel}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Bath className="w-4 h-4 text-[#E5BA73]" />
              <span className="font-semibold">{property.bathrooms} Baths</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Square className="w-4 h-4 text-[#E5BA73]" />
              <span className="font-semibold">{property.area_sqft.toLocaleString()} sqft</span>
            </div>
          </div>

          {/* Grounded Matching Reason */}
          {scoreBreakdown && scoreBreakdown.matchingReasons.length > 0 && (
            <div className="p-2.5 rounded-xl bg-[#340e26] border border-[#521b3f] text-[11px] text-[#E5D7E0] mb-3.5 space-y-1">
              <div className="font-bold text-[#E5BA73] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-[#E5BA73]" />
                Why this matches:
              </div>
              <p className="line-clamp-2 leading-relaxed text-[#D2C0CD]">
                {scoreBreakdown.matchingReasons[0]}
              </p>
            </div>
          )}

          {/* Payment Plan Highlight */}
          {pkg?.payment_plan && (
            <div className="flex items-center gap-1.5 text-[11px] text-[#D2C0CD] mb-3">
              <Calendar className="w-3.5 h-3.5 text-[#E5BA73]" />
              <span className="line-clamp-1">{pkg.payment_plan}</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-3 border-t border-[#521b3f] flex flex-col gap-2 mt-auto">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onToggleCompare(property)}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                isCompared
                  ? 'bg-[#E5BA73]/20 border-[#E5BA73] text-[#E5BA73]'
                  : 'bg-[#340e26] border-[#591d44] text-[#E5D7E0] hover:bg-[#481638] hover:text-white'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{isCompared ? 'Compared' : 'Compare'}</span>
            </button>

            <button
              onClick={() => onViewDetails(property)}
              className="py-2 px-3 rounded-xl text-xs font-semibold bg-[#340e26] border border-[#591d44] text-[#E5D7E0] hover:bg-[#481638] hover:text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#E5BA73]" />
              <span>View Details</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onRequestViewing(property)}
              className="py-2 px-3 rounded-xl text-xs font-semibold bg-[#4e193e] hover:bg-[#5e1e4a] border border-[#6f2458] text-[#E5BA73] flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <CalendarClock className="w-3.5 h-3.5 text-[#E5BA73]" />
              <span>Request Viewing</span>
            </button>

            <button
              onClick={() => onEnquire(property)}
              className="py-2 px-3 rounded-xl text-xs font-semibold bg-[#E5BA73] hover:bg-[#ecc784] text-[#2E0B22] flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#2E0B22]" />
              <span>Enquire</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
