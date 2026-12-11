import React from 'react';
import { Sparkles, Sun, Moon, Wand2, Heart, Globe2, Gift } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { ProductCategory } from '../types';

interface HeroSectionProps {
  logoUrl?: string;
  onShopCategory: (cat: 'all' | ProductCategory) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  logoUrl,
  onShopCategory,
}) => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      {/* 3. Hero Section */}
      <section
        id="home"
        className="relative pt-10 pb-14 sm:pt-16 sm:pb-20 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy & 4 Neon CTA Buttons */}
            <div className="lg:col-span-7 text-center lg:text-left space-y-6">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#7B2FFF]/25 border border-[#00D4FF]/60 shadow-[0_0_24px_rgba(0,212,255,0.28)]">
                <Sparkles className="w-4 h-4 text-[#00FF9D]" />
                <span className="text-xs sm:text-sm font-display font-extrabold uppercase tracking-[0.22em] text-[#FFD166]">
                  Welcome to
                </span>
                <Sparkles className="w-4 h-4 text-[#FF2E9A]" />
              </div>

              <h1 className="font-display font-black uppercase leading-[0.95] tracking-tight text-5xl sm:text-6xl xl:text-7xl heading-cosmic">
                TAMRA&apos;S DREAM WORLD
              </h1>

              <p className="text-base sm:text-lg lg:text-xl text-[#E9D5FF] max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Bold, dreamy, handmade{' '}
                <span className="text-[#00D4FF] font-bold">sun catchers</span> and{' '}
                <span className="text-[#FF6FB5] font-bold">dream catchers</span> woven
                with cosmic colour, sparkling crystals, and badass girly magic. Shop
                the catalogue or dream up a{' '}
                <span className="text-[#00FF9D] font-bold">one-of-a-kind custom piece</span>{' '}
                made just for you.
              </p>

              {/* 4 Chunky Neon Pill Buttons */}
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center lg:justify-start gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onShopCategory('sun_catcher');
                    scrollTo('shop');
                  }}
                  className="btn-neon-primary text-sm sm:text-base"
                >
                  <Sun className="w-5 h-5" />
                  Shop Sun Catchers
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onShopCategory('dream_catcher');
                    scrollTo('shop');
                  }}
                  className="btn-neon-blue text-sm sm:text-base"
                >
                  <Moon className="w-5 h-5" />
                  Shop Dream Catchers
                </button>

                <button
                  type="button"
                  onClick={() => scrollTo('custom-orders')}
                  className="btn-neon-green text-sm sm:text-base"
                >
                  <Wand2 className="w-5 h-5" />
                  Order Custom
                </button>

                <button
                  type="button"
                  onClick={() => scrollTo('about')}
                  className="btn-neon-outline text-sm sm:text-base"
                >
                  <Heart className="w-5 h-5" />
                  Meet Tamra
                </button>
              </div>
            </div>

            {/* Right: Big Floating Logo with Rotating Neon Glow Ring */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <BrandLogo logoUrl={logoUrl} size="hero" />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Trust Strip (Blue, Pink & Green Neon Accents) */}
      <section aria-label="Store promises" className="relative py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto rounded-[28px] p-[2px] bg-gradient-to-r from-[#FF2E9A] via-[#00D4FF] to-[#00FF9D] shadow-[0_0_36px_rgba(255,46,154,0.28),0_0_36px_rgba(0,212,255,0.24)]">
          <div className="rounded-[26px] bg-[#0B0520]/95 px-6 py-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div className="flex items-center justify-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#FF2E9A]/20 border border-[#FF2E9A] flex items-center justify-center shadow-[0_0_16px_rgba(255,46,154,0.5)]">
                <Heart className="w-5 h-5 text-[#FF6FB5]" />
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-sm sm:text-base text-white">
                Handmade With Love
              </span>
            </div>

            <div className="flex items-center justify-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#00D4FF]/20 border border-[#00D4FF] flex items-center justify-center shadow-[0_0_16px_rgba(0,212,255,0.5)]">
                <Gift className="w-5 h-5 text-[#00D4FF]" />
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-sm sm:text-base text-white">
                Dreamy Gifts For Her
              </span>
            </div>

            <div className="flex items-center justify-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#00FF9D]/20 border border-[#00FF9D] flex items-center justify-center shadow-[0_0_16px_rgba(0,255,157,0.5)]">
                <Globe2 className="w-5 h-5 text-[#00FF9D]" />
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-sm sm:text-base text-white">
                Ships Worldwide
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
