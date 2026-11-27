import React, { useState } from 'react';
import {
  PropertyRecord,
  ProjectRecord,
  PackageRecord,
  PaymentPlanRecord,
} from '../../types/property';
import {
  X,
  Bed,
  Bath,
  Square,
  MapPin,
  Calendar,
  Building,
  ShieldCheck,
  CheckCircle2,
  CalendarClock,
  MessageSquare,
  Sparkles,
  Layers,
  Car,
  Maximize2,
} from 'lucide-react';

interface PropertyDetailsModalProps {
  property: PropertyRecord;
  project?: ProjectRecord;
  pkg?: PackageRecord;
  paymentPlan?: PaymentPlanRecord;
  onClose: () => void;
  onRequestViewing: (prop: PropertyRecord) => void;
  onEnquire: (prop: PropertyRecord) => void;
}

export const PropertyDetailsModal: React.FC<PropertyDetailsModalProps> = ({
  property,
  project,
  pkg,
  paymentPlan,
  onClose,
  onRequestViewing,
  onEnquire,
}) => {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);

  const images = property.images && property.images.length > 0
    ? property.images
    : [
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
      ];

  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('en-AE', {
      style: 'currency',
      currency: 'AED',
      maximumFractionDigits: 0,
    }).format(p);
  };

  const bedLabel =
    property.bedrooms === 0 ? 'Studio' : `${property.bedrooms} Bedroom${property.bedrooms > 1 ? 's' : ''}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-[#1d0520] border border-[#52174c] rounded-3xl shadow-2xl overflow-hidden text-white flex flex-col max-h-[90vh]">
        {/* Header Bar */}
        <div className="p-4 sm:px-6 border-b border-[#3d0e3a] bg-[#240726] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <span className="text-xs font-semibold text-emerald-300">
                {property.verification_status === 'verified' ? 'Verified Lyka Listing' : 'Sample Dataset'}
              </span>
              <span className="text-[10px] text-amber-200/50 block font-mono">
                ID: {property.property_id} • Verified {property.last_verified_at.split('T')[0]}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#2e092c] hover:bg-[#3d0d3b] text-amber-200/80 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Gallery View */}
          <div className="space-y-3">
            <div className="relative h-64 sm:h-80 w-full rounded-2xl overflow-hidden bg-slate-900 border border-[#481242]">
              <img
                src={images[selectedImageIdx]}
                alt=""
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-xs font-mono text-amber-100">
                {selectedImageIdx + 1} / {images.length}
              </div>
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`h-16 w-24 flex-shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      selectedImageIdx === idx ? 'border-[#d4af37] scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title, Developer & Price Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#3b0d38]">
            <div>
              <div className="flex items-center gap-2 text-xs text-amber-200/70 mb-1">
                <Building className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>{project?.developer || 'Emaar Properties'}</span>
                <span>•</span>
                <span className="capitalize">{property.completion_status}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight">
                {project?.project_name || property.address}
              </h2>
              <div className="flex items-center gap-1.5 text-xs text-amber-200/80 mt-1">
                <MapPin className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>{property.address}, {property.community}, {property.city}</span>
              </div>
            </div>

            <div className="sm:text-right bg-[#2b082b] p-3 rounded-2xl border border-[#4d1348]">
              <div className="text-2xl sm:text-3xl font-serif font-bold text-[#f3cf7a]">
                {formatPrice(property.price)}
              </div>
              <div className="text-xs text-amber-200/60 font-mono">
                AED {Math.round(property.price / (property.area_sqft || 1)).toLocaleString()} / sqft
              </div>
            </div>
          </div>

          {/* Key Specifications Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#250727] border border-[#481244]">
              <div className="flex items-center gap-1.5 text-xs text-amber-200/60 mb-1">
                <Bed className="w-4 h-4 text-[#e5c07b]" />
                <span>Bedrooms</span>
              </div>
              <div className="text-base font-bold text-white">{bedLabel}</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#250727] border border-[#481244]">
              <div className="flex items-center gap-1.5 text-xs text-amber-200/60 mb-1">
                <Bath className="w-4 h-4 text-[#e5c07b]" />
                <span>Bathrooms</span>
              </div>
              <div className="text-base font-bold text-white">{property.bathrooms} Baths</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#250727] border border-[#481244]">
              <div className="flex items-center gap-1.5 text-xs text-amber-200/60 mb-1">
                <Square className="w-4 h-4 text-[#e5c07b]" />
                <span>Built-up Area</span>
              </div>
              <div className="text-base font-bold text-white">{property.area_sqft.toLocaleString()} sqft</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#250727] border border-[#481244]">
              <div className="flex items-center gap-1.5 text-xs text-amber-200/60 mb-1">
                <Car className="w-4 h-4 text-[#e5c07b]" />
                <span>Parking</span>
              </div>
              <div className="text-base font-bold text-white">{property.parking} Dedicated</div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#f3cf7a]">Property Overview</h4>
            <p className="text-sm text-amber-100/80 leading-relaxed bg-[#220624] p-4 rounded-2xl border border-[#441040]">
              {property.description}
            </p>
          </div>

          {/* Payment Plan & Terms */}
          {(pkg || paymentPlan) && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#f3cf7a] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#d4af37]" />
                Verified Payment Schedule
              </h4>
              <div className="bg-[#240726] p-4 rounded-2xl border border-[#4c1247] space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[#3d0e3a]">
                  <span className="text-amber-200/70">Payment Structure:</span>
                  <span className="font-semibold text-white">{pkg?.payment_plan || 'Flexible Terms'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#3d0e3a]">
                  <span className="text-amber-200/70">Down Payment:</span>
                  <span className="font-semibold text-[#f3cf7a]">{pkg?.down_payment || '10-20%'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#3d0e3a]">
                  <span className="text-amber-200/70">Handover Date:</span>
                  <span className="font-semibold text-white">{property.handover_date || 'Ready'}</span>
                </div>
                {pkg?.included_benefits && pkg.included_benefits.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[11px] text-[#e5c07b] font-semibold block mb-1">Included Exclusive Benefits:</span>
                    <ul className="list-disc list-inside space-y-0.5 text-amber-100/80 text-[11px]">
                      {pkg.included_benefits.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Amenities & Features */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#f3cf7a]">Amenities & Features</h4>
            <div className="flex flex-wrap gap-2">
              {property.amenities.map((amenity, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#250727] border border-[#491244] text-xs text-amber-100/90"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:px-6 border-t border-[#3d0e3a] bg-[#240726] flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-[#4e1349] text-xs font-semibold text-amber-200/80 hover:bg-[#340c33] transition-all cursor-pointer"
          >
            Back to Catalog
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onRequestViewing(property);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#440d41] hover:bg-[#5b1357] border border-[#71196c] text-[#f3cf7a] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>Request Viewing</span>
            </button>

            <button
              onClick={() => {
                onClose();
                onEnquire(property);
              }}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b38f2a] hover:from-[#e5c07b] hover:to-[#c49f38] text-[#19041d] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-[#d4af37]/20"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Enquire Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
