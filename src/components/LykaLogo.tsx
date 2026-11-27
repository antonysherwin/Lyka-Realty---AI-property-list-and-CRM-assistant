import React from 'react';

interface LykaLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
}

export const LykaLogo: React.FC<LykaLogoProps> = ({
  className = '',
  size = 'md',
}) => {
  const heightClasses = {
    xs: 'h-7',
    sm: 'h-9',
    md: 'h-11',
    lg: 'h-14',
    xl: 'h-16',
  };

  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      <img
        src="/logo.png"
        alt="Lyka Realty"
        className={`${heightClasses[size]} w-auto object-contain lyka-logo-img`}
        onError={(e) => {
          // Fallback if image fails to load
          const target = e.currentTarget;
          target.style.display = 'none';
          const sibling = target.nextElementSibling as HTMLElement;
          if (sibling) sibling.style.display = 'flex';
        }}
      />
      {/* Fallback inline SVG emblem + typography */}
      <div className="hidden items-center gap-2.5">
        <svg height="34" viewBox="0 0 38 42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 14.5L13.5 9.2V37H4V14.5Z" fill="#ECC682" />
          <path d="M16.5 3L30 11.2V37H20.5V10.2L16.5 7.8V3Z" fill="#D9A048" />
          <rect x="4" y="34.5" width="26" height="3" rx="1" fill="#ECC682" />
        </svg>
        <div className="flex flex-col leading-none">
          <span className="font-sans font-black text-2xl text-white tracking-tight">Lyka</span>
          <span className="font-serif font-semibold text-[11px] text-[#ECC682] tracking-[0.2em] uppercase">Realty</span>
        </div>
      </div>
    </div>
  );
};
