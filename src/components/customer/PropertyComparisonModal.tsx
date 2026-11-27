import React from 'react';
import { PropertyRecord } from '../../types/property';
import { X, Scale, Bed, Bath, Square, MapPin, CheckCircle2, Calendar, MessageSquare, CalendarClock } from 'lucide-react';

interface PropertyComparisonModalProps {
  properties: PropertyRecord[];
  onClose: () => void;
  onRemoveFromCompare: (propertyId: string) => void;
  onRequestViewing: (prop: PropertyRecord) => void;
  onEnquire: (prop: PropertyRecord) => void;
}

export const PropertyComparisonModal: React.FC<PropertyComparisonModalProps> = ({
  properties,
  onClose,
  onRemoveFromCompare,
  onRequestViewing,
  onEnquire,
}) => {
  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('en-AE', {
      style: 'currency',
      currency: 'AED',
      maximumFractionDigits: 0,
    }).format(p);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl bg-[#1d0520] border border-[#52174c] rounded-3xl shadow-2xl overflow-hidden text-white flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:px-6 border-b border-[#3d0e3a] bg-[#240726] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#3b0d38] text-[#f3cf7a]">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-lg text-white">Property Comparison</h2>
              <p className="text-xs text-amber-200/60">Comparing {properties.length} selected residences side-by-side</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#2e092c] hover:bg-[#3d0d3b] text-amber-200/80 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Comparison Content Table */}
        <div className="flex-1 overflow-x-auto p-4 sm:p-6">
          {properties.length === 0 ? (
            <div className="text-center py-12 text-amber-200/60 text-sm">
              No properties selected for comparison. Click "Compare" on any property card to add it here.
            </div>
          ) : (
            <div className="min-w-[650px] space-y-4">
              {/* Properties Cards Top Row */}
              <div className="grid grid-cols-4 gap-4">
                <div className="font-bold text-xs uppercase tracking-wider text-amber-200/50 pt-6">
                  Residences
                </div>
                {properties.map((prop) => (
                  <div
                    key={prop.property_id}
                    className="relative bg-[#260727] p-3 rounded-2xl border border-[#4d1348] flex flex-col justify-between"
                  >
                    <button
                      onClick={() => onRemoveFromCompare(prop.property_id)}
                      className="absolute top-2 right-2 p-1 rounded-full bg-black/60 text-amber-200/70 hover:text-white hover:bg-rose-950 transition-all cursor-pointer"
                      title="Remove from comparison"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <img
                      src={prop.images[0]}
                      alt=""
                      className="w-full h-28 object-cover rounded-xl mb-2"
                    />
                    <div className="font-bold text-sm text-white truncate">{prop.address}</div>
                    <div className="text-xs text-amber-200/70 truncate mb-1">{prop.community}</div>
                    <div className="text-base font-serif font-bold text-[#f3cf7a]">
                      {formatPrice(prop.price)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Specs Rows */}
              <div className="border-t border-[#3b0d38] pt-3 space-y-2 text-xs">
                {/* Price / sqft */}
                <div className="grid grid-cols-4 gap-4 py-2 border-b border-[#2e092e]">
                  <span className="font-semibold text-amber-200/60">Rate per Sqft</span>
                  {properties.map((prop) => (
                    <span key={prop.property_id} className="font-mono text-white">
                      AED {Math.round(prop.price / (prop.area_sqft || 1)).toLocaleString()} / sqft
                    </span>
                  ))}
                </div>

                {/* Bedrooms */}
                <div className="grid grid-cols-4 gap-4 py-2 border-b border-[#2e092e]">
                  <span className="font-semibold text-amber-200/60">Bedrooms</span>
                  {properties.map((prop) => (
                    <span key={prop.property_id} className="font-medium text-white">
                      {prop.bedrooms === 0 ? 'Studio' : `${prop.bedrooms} Bedroom${prop.bedrooms > 1 ? 's' : ''}`}
                    </span>
                  ))}
                </div>

                {/* Built-up Area */}
                <div className="grid grid-cols-4 gap-4 py-2 border-b border-[#2e092e]">
                  <span className="font-semibold text-amber-200/60">Area</span>
                  {properties.map((prop) => (
                    <span key={prop.property_id} className="font-medium text-white">
                      {prop.area_sqft.toLocaleString()} sqft
                    </span>
                  ))}
                </div>

                {/* Completion & Handover */}
                <div className="grid grid-cols-4 gap-4 py-2 border-b border-[#2e092e]">
                  <span className="font-semibold text-amber-200/60">Handover Status</span>
                  {properties.map((prop) => (
                    <span key={prop.property_id} className="capitalize text-emerald-300 font-semibold">
                      {prop.completion_status === 'ready' ? 'Ready to Move' : prop.handover_date || 'Off-Plan'}
                    </span>
                  ))}
                </div>

                {/* Furnishing */}
                <div className="grid grid-cols-4 gap-4 py-2 border-b border-[#2e092e]">
                  <span className="font-semibold text-amber-200/60">Furnishing</span>
                  {properties.map((prop) => (
                    <span key={prop.property_id} className="capitalize text-amber-100">
                      {prop.furnishing_status}
                    </span>
                  ))}
                </div>

                {/* View */}
                <div className="grid grid-cols-4 gap-4 py-2 border-b border-[#2e092e]">
                  <span className="font-semibold text-amber-200/60">View</span>
                  {properties.map((prop) => (
                    <span key={prop.property_id} className="text-amber-100 truncate">
                      {prop.view || 'Community View'}
                    </span>
                  ))}
                </div>

                {/* Key Amenities */}
                <div className="grid grid-cols-4 gap-4 py-2 border-b border-[#2e092e]">
                  <span className="font-semibold text-amber-200/60">Key Amenities</span>
                  {properties.map((prop) => (
                    <div key={prop.property_id} className="space-y-1">
                      {prop.amenities.slice(0, 3).map((a, i) => (
                        <div key={i} className="text-[11px] text-amber-100/80 truncate">
                          • {a}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                {/* Action Buttons Row */}
                <div className="grid grid-cols-4 gap-4 pt-4">
                  <span className="font-semibold text-amber-200/60">Action</span>
                  {properties.map((prop) => (
                    <div key={prop.property_id} className="space-y-2">
                      <button
                        onClick={() => {
                          onClose();
                          onRequestViewing(prop);
                        }}
                        className="w-full py-2 px-2.5 rounded-xl bg-[#440d41] hover:bg-[#5b1357] text-[#f3cf7a] text-xs font-bold transition-all cursor-pointer border border-[#71196c]"
                      >
                        Viewing
                      </button>
                      <button
                        onClick={() => {
                          onClose();
                          onEnquire(prop);
                        }}
                        className="w-full py-2 px-2.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b38f2a] text-[#1a041f] text-xs font-bold transition-all cursor-pointer shadow-md"
                      >
                        Enquire
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
