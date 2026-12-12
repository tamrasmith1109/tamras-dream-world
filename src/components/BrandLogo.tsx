import React from 'react';
import { DEFAULT_LOGO_URL } from '../data/defaults';

interface BrandLogoProps {
  logoUrl?: string;
  size?: 'nav' | 'small' | 'hero';
  className?: string;
}

/**
 * Displays Tam's Dream World logo with strict aspect ratio preservation,
 * zero recoloring, and clear breathing room around the emblem.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  logoUrl,
  size = 'small',
  className = '',
}) => {
  const src = logoUrl && logoUrl.trim() ? logoUrl : DEFAULT_LOGO_URL;

  if (size === 'hero') {
    return (
      <div
        className={`relative mx-auto flex items-center justify-center p-5 sm:p-7 animate-float-logo ${className}`}
      >
        {/* Rotating neon blue / pink / green glow ring */}
        <div
          aria-hidden="true"
          className="absolute inset-1 rounded-full bg-[conic-gradient(from_0deg,#FF2E9A,#7B2FFF,#00D4FF,#00FF9D,#FFD166,#FF2E9A)] blur-xl opacity-70 animate-spin-ring"
        />
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-full bg-[conic-gradient(from_180deg,#00D4FF,#FF2E9A,#00FF9D,#7B2FFF,#00D4FF)] p-[3px] animate-spin-ring"
        >
          <div className="w-full h-full rounded-full bg-[#070312]" />
        </div>

        {/* Clean dark clear-space frame preserving exact logo proportions & colors */}
        <div className="relative z-10 w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96 rounded-full bg-black p-4 sm:p-5 flex items-center justify-center shadow-[0_0_55px_rgba(255,46,154,0.45),0_0_75px_rgba(0,212,255,0.35)] border border-[#FFD166]/40 overflow-hidden">
          <img
            src={src}
            alt="Tam's Dream World Logo"
            width={360}
            height={360}
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-contain select-none"
          />
        </div>
      </div>
    );
  }

  if (size === 'nav') {
    return (
      <div
        className={`shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-black p-1.5 border border-[#FFD166]/55 shadow-[0_0_18px_rgba(255,46,154,0.45),0_0_16px_rgba(0,212,255,0.35)] overflow-hidden flex items-center justify-center ${className}`}
      >
        <img
          src={src}
          alt="Tam's Dream World Logo"
          width={56}
          height={56}
          decoding="async"
          className="w-full h-full object-contain select-none"
        />
      </div>
    );
  }

  // 'small' — used in Footer, About Tam, and Checkout / Thank You
  return (
    <div
      className={`shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-black p-2 border border-[#FFD166]/55 shadow-[0_0_22px_rgba(255,46,154,0.4),0_0_22px_rgba(0,212,255,0.32),0_0_14px_rgba(0,255,157,0.25)] overflow-hidden flex items-center justify-center ${className}`}
    >
      <img
        src={src}
        alt="Tam's Dream World Logo"
        width={96}
        height={96}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-contain select-none"
      />
    </div>
  );
};
