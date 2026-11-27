import React from 'react';
import { Tag, Building, Sparkles } from 'lucide-react';

export interface PriceTierFilter {
  id: 'all' | 'affordable' | 'mid-range' | 'premium' | 'luxury' | 'ultra-luxury';
  label: string;
  sublabel: string;
  min?: number;
  max?: number;
}

interface PriceDiscoveryBarProps {
  activeTier: string;
  onSelectTier: (tier: PriceTierFilter) => void;
  countsByTier: Record<string, number>;
  completionFilter: 'all' | 'ready' | 'off-plan';
  onCompletionFilterChange: (status: 'all' | 'ready' | 'off-plan') => void;
}

export const PRICE_TIERS: PriceTierFilter[] = [
  { id: 'all', label: 'All Inventory', sublabel: 'Complete catalog' },
  { id: 'affordable', label: 'Affordable', sublabel: 'AED 250K – 1M', min: 250000, max: 1000000 },
  { id: 'mid-range', label: 'Mid-Range', sublabel: 'AED 1M – 2M', min: 1000000, max: 2000000 },
  { id: 'premium', label: 'Premium', sublabel: 'AED 2M – 5M', min: 2000000, max: 5000000 },
  { id: 'luxury', label: 'Luxury', sublabel: 'AED 5M – 15M', min: 5000000, max: 15000000 },
  { id: 'ultra-luxury', label: 'Ultra-Luxury', sublabel: 'AED 15M+', min: 15000000 },
];

export const PriceDiscoveryBar: React.FC<PriceDiscoveryBarProps> = ({
  activeTier,
  onSelectTier,
  countsByTier,
  completionFilter,
  onCompletionFilterChange,
}) => {
  return (
    <div className="py-5 px-4 lg:px-8 border-b border-[#521b3f] bg-[#340e26]">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Tier Pills */}
        <div className="flex items-center gap-2.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
          {PRICE_TIERS.map((tier) => {
            const isActive = activeTier === tier.id;
            const count = countsByTier[tier.id] ?? 0;

            return (
              <button
                key={tier.id}
                onClick={() => onSelectTier(tier)}
                className={`flex-shrink-0 px-4 py-2 rounded-2xl text-left border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#4e193e] border-[#E5BA73] text-white shadow-md ring-1 ring-[#E5BA73]/50'
                    : 'bg-[#3e132e] border-[#591d44] text-[#E5D7E0] hover:bg-[#481638] hover:text-white hover:border-[#732758]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold ${isActive ? 'text-[#E5BA73]' : 'text-white'}`}>
                    {tier.label}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                      isActive ? 'bg-[#E5BA73] text-[#2E0B22] font-bold' : 'bg-[#4e193e] text-[#D2C0CD]'
                    }`}
                  >
                    {count}
                  </span>
                </div>
                <div className="text-[10px] text-[#C4B2BE] mt-0.5">{tier.sublabel}</div>
              </button>
            );
          })}
        </div>

        {/* Completion Status Toggle (All / Ready / Off-Plan) */}
        <div className="flex items-center gap-1.5 bg-[#3e132e] p-1.5 rounded-full border border-[#591d44] text-xs self-end md:self-auto">
          <span className="text-[11px] text-[#C4B2BE] px-2 font-medium">Status:</span>
          {(['all', 'ready', 'off-plan'] as const).map((status) => (
            <button
              key={status}
              onClick={() => onCompletionFilterChange(status)}
              className={`px-3 py-1 rounded-full capitalize transition-all cursor-pointer text-xs font-medium ${
                completionFilter === status
                  ? 'bg-[#E5BA73] text-[#2E0B22] font-semibold shadow-sm'
                  : 'text-[#E5D7E0] hover:text-white hover:bg-[#4a1839]'
              }`}
            >
              {status === 'all' ? 'All' : status === 'ready' ? 'Ready to Move' : 'Off-Plan'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
