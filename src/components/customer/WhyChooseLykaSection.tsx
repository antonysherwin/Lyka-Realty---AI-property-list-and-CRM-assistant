import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CountUpNumber } from '../common/CountUpNumber';

interface WhyChooseLykaSectionProps {
  onBookCall?: () => void;
  onWhyLyka?: () => void;
}

export const WhyChooseLykaSection: React.FC<WhyChooseLykaSectionProps> = ({
  onBookCall,
  onWhyLyka,
}) => {
  return (
    <section id="why-choose-lyka-section" className="relative overflow-hidden bg-[#3e132e] text-white pt-10 pb-16 px-4 sm:px-6 lg:px-8 border-b border-[#521b3f]">
      {/* Subtle ambient luxury light vignette */}
      <div className="absolute inset-0 bg-radial from-[#531b3e]/40 via-transparent to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Eyebrow, Heading, Paragraph, CTA Button */}
          <div className="lg:col-span-7 space-y-6">
            {/* Eyebrow with leading dash */}
            <div className="flex items-center gap-3">
              <span className="w-8 h-[2px] bg-[#E5BA73]" />
              <span className="text-[#E5BA73] text-xs font-bold tracking-[0.22em] uppercase font-sans">
                WHY CHOOSE LYKA
              </span>
            </div>

            {/* Editorial Serif Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-normal font-serif tracking-tight text-white leading-[1.12]">
              Why Choose Lyka Realty<br className="hidden sm:inline" /> for Dubai Real Estate?
            </h1>

            {/* Subtitle / Paragraph */}
            <p className="text-sm sm:text-base text-[#E5D7E0] leading-relaxed max-w-2xl font-light">
              Choosing the right real estate partner can make all the difference. Whether you're buying
              your first home, searching for a luxury property, or looking for the perfect commercial
              space, Lyka Realty is here to guide you with expert advice, local market expertise, and a
              commitment to putting your needs first.
            </p>

            {/* Gold Pill CTA Button */}
            <div className="pt-2">
              <button
                onClick={onWhyLyka || onBookCall}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#E5BA73] hover:bg-[#ecc784] text-[#2E0B22] font-semibold text-sm shadow-md transition-all duration-200 cursor-pointer active:scale-95"
              >
                <span>Why Lyka</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Key Stats in Editorial Serif Gold */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10 pt-4 lg:pt-0">
            {/* Stat 1: AED 3B+ */}
            <div className="space-y-1.5">
              <div className="flex items-baseline text-[#E5BA73]">
                <span className="text-base sm:text-lg font-serif italic mr-1.5">AED</span>
                <span className="text-4xl sm:text-5xl font-serif font-bold">
                  <CountUpNumber value={3} suffix="B+" duration={1600} />
                </span>
              </div>
              <p className="text-[11px] font-sans font-medium tracking-[0.16em] uppercase text-[#D2C0CD] leading-snug">
                PROPERTY SOLD · OVER AED 3 BILLION IN PROPERTY SALES
              </p>
            </div>

            {/* Stat 2: 82% */}
            <div className="space-y-1.5">
              <div className="text-4xl sm:text-5xl font-serif font-bold text-[#E5BA73]">
                <CountUpNumber value={82} suffix="%" duration={1800} />
              </div>
              <p className="text-[11px] font-sans font-medium tracking-[0.16em] uppercase text-[#D2C0CD] leading-snug">
                AGENT SUCCESS RATE · OUTPERFORMING THE INDUSTRY AVERAGE
              </p>
            </div>

            {/* Stat 3: 90% */}
            <div className="space-y-1.5">
              <div className="text-4xl sm:text-5xl font-serif font-bold text-[#E5BA73]">
                <CountUpNumber value={90} suffix="%" duration={1900} />
              </div>
              <p className="text-[11px] font-sans font-medium tracking-[0.16em] uppercase text-[#D2C0CD] leading-snug">
                CLIENT RETENTION · CLIENT SATISFACTION
              </p>
            </div>

            {/* Stat 4: Residential & Commercial */}
            <div className="space-y-1.5">
              <div className="text-2xl sm:text-3xl font-serif font-bold text-[#E5BA73] leading-tight">
                Residential &amp; Commercial
              </div>
              <p className="text-[11px] font-sans font-medium tracking-[0.16em] uppercase text-[#D2C0CD] leading-snug">
                PROPERTIES ACROSS DUBAI'S PRIME COMMUNITIES
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
