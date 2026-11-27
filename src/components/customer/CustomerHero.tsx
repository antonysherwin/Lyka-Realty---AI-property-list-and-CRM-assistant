import React, { useState } from 'react';
import { Search, Sparkles, Mic, ArrowRight, Compass } from 'lucide-react';

interface CustomerHeroProps {
  onSearch: (query: string) => void;
  onOpenVoice: () => void;
  onOpenChat: () => void;
  isLoading?: boolean;
}

export const CustomerHero: React.FC<CustomerHeroProps> = ({
  onSearch,
  onOpenVoice,
  onOpenChat,
  isLoading,
}) => {
  const [searchInput, setSearchInput] = useState('');

  const samplePrompts = [
    {
      label: '2-Bed Dubai Marina ≤ 2M',
      query: 'I need a two-bedroom apartment in Dubai Marina under AED 2 million, preferably ready to move in.',
    },
    {
      label: 'Affordable Studio in JVC',
      query: 'Show me an affordable studio in Dubai with high rental yield.',
    },
    {
      label: 'Palm Jumeirah Luxury Villa',
      query: 'I want a luxury beachfront villa with a budget of AED 15 million on Palm Jumeirah.',
    },
    {
      label: 'Flexible Payment Plan',
      query: 'Show me verified properties with 5-year post-handover payment plans.',
    },
  ];

  const defaultPlaceholderQuery = '2-bedroom apartment in Dubai Marina under AED 2M ready to move in';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchInput.trim() || defaultPlaceholderQuery;
    if (!searchInput.trim()) {
      setSearchInput(query);
    }
    onSearch(query);
  };

  return (
    <section className="relative overflow-hidden pt-10 pb-12 px-4 lg:px-8 border-b border-[#521b3f] bg-[#3a112b]">
      {/* Background Ambient Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-80 bg-gradient-to-b from-[#6b1e4a]/25 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

      <div className="max-w-4xl mx-auto text-center">
        {/* Verification & Tech Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#481636] border border-[#E5BA73]/40 text-[#E5BA73] text-xs font-semibold mb-6 shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-[#E5BA73]" />
          <span>Intelligent Real Estate Search</span>
          <span className="w-1 h-1 rounded-full bg-[#E5BA73]" />
          <span className="text-[#E5D7E0] font-normal">Grounded Verified Inventory</span>
        </div>

        {/* Main Headline & Subheading */}
        <h2 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white mb-4 leading-tight">
          Find your dream Dubai property with{' '}
          <span className="text-[#E5BA73]">
            Lyka Realty AI
          </span>
        </h2>

        <p className="text-sm sm:text-base text-[#E5D7E0] max-w-2xl mx-auto mb-8 font-light leading-relaxed">
          Search with plain natural language. Our AI matches your exact budget, preferred community, and lifestyle criteria in seconds.
        </p>

        {/* Natural Language Search Bar */}
        <form onSubmit={handleSubmit} className="relative max-w-3xl mx-auto mb-5">
          <div className="relative flex items-center bg-[#2f0c23] border-2 border-[#5c1f46] hover:border-[#E5BA73]/80 focus-within:border-[#E5BA73] rounded-full shadow-2xl p-1.5 transition-all">
            <div className="pl-4 pr-2 text-[#E5BA73]">
              <Search className="w-5 h-5" />
            </div>

            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="e.g. 2-bedroom apartment in Dubai Marina under AED 2M ready to move in..."
              className="flex-1 bg-transparent border-none text-sm sm:text-base text-white placeholder-[#C4B2BE] focus:outline-none px-2"
            />

            {/* Mic voice search shortcut */}
            <button
              type="button"
              onClick={onOpenVoice}
              title="Speak your property requirements"
              className="p-2 sm:px-3.5 rounded-full bg-[#461637] hover:bg-[#561c44] text-[#E5BA73] transition-all flex items-center gap-1.5 text-xs font-medium cursor-pointer border border-[#5d2047] mr-1.5"
            >
              <Mic className="w-4 h-4 text-[#E5BA73]" />
              <span className="hidden sm:inline">Voice</span>
            </button>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2.5 rounded-full bg-[#E5BA73] hover:bg-[#ecc784] text-[#2E0B22] text-sm font-semibold shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{isLoading ? 'Searching...' : 'Search'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Quick Suggestion Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-[#C4B2BE] flex items-center gap-1 mr-1">
            <Compass className="w-3.5 h-3.5 text-[#E5BA73]" />
            Try searching:
          </span>
          {samplePrompts.map((p, idx) => (
            <button
              key={idx}
              onClick={() => {
                setSearchInput(p.query);
                onSearch(p.query);
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#461637] hover:bg-[#561c44] border border-[#5d2047] hover:border-[#E5BA73]/60 text-[#E5D7E0] hover:text-white transition-all cursor-pointer shadow-sm text-left"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
