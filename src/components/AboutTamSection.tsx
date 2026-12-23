import React from 'react';
import {
  Sparkles,
  Wand2,
  Mail,
  ArrowLeft,
  ShoppingBag,
  Heart,
  Truck,
  Gem,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import studioCraftImg from '../assets/images/perth_studio_making_craft_1798053196233.jpg';
import type { PageView, ShopCategoryFilter, StoreSettings } from '../types';

interface AboutTamSectionProps {
  settings: StoreSettings;
  onNavigate: (
    page: PageView,
    opts?: { category?: ShopCategoryFilter; scrollToShop?: boolean },
  ) => void;
}

export const AboutTamSection: React.FC<AboutTamSectionProps> = ({
  settings,
  onNavigate,
}) => {
  const hasCustomStory = Boolean(settings.aboutStory && settings.aboutStory.trim());
  const studioPhotoSrc =
    settings.aboutPhotoUrl && settings.aboutPhotoUrl.trim()
      ? settings.aboutPhotoUrl.trim()
      : studioCraftImg;

  return (
    <section id="about" className="relative py-8 sm:py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Clean Subpage Breadcrumb Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home', { category: 'all' })}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-[#00D4FF]/45 hover:border-[#FF2E9A] text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#00D4FF]" />
            Back to Shop
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-[#E9D5FF]/70 font-display uppercase tracking-wider"
          >
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#00D4FF] cursor-pointer"
            >
              Home
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#FFD166] font-bold">About Tamra</span>
          </nav>
        </div>

        <div className="rounded-[28px] p-[1.5px] bg-gradient-to-br from-[#FF2E9A] via-[#7B2FFF] via-[#00D4FF] to-[#00FF9D] shadow-[0_0_40px_rgba(123,47,255,0.24)]">
          <div className="rounded-[26.5px] bg-[#0B041E]/96 p-5 sm:p-10 lg:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left: Real Perth Studio Craft Workbench / Maker Photo */}
              <div className="lg:col-span-5 flex flex-col items-center gap-4">
                <div className="relative w-full aspect-[4/3] sm:aspect-[4/5] max-w-md rounded-[22px] overflow-hidden border border-[#00D4FF]/55 bg-[#080316] shadow-[0_0_28px_rgba(0,212,255,0.2)]">
                  <img
                    src={studioPhotoSrc}
                    alt="Tamra hand-crafting a macrame dreamcatcher and crystal suncatcher at her Perth, WA studio workbench"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070312]/95 via-[#070312]/70 to-transparent p-4">
                    <p className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#00FF9D]">
                      Perth, Western Australia Studio
                    </p>
                    <p className="text-xs text-white/90">
                      Every hoop, crystal prism &amp; feather knotted by hand
                    </p>
                  </div>
                </div>

                <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-4 grid grid-cols-1 gap-2.5 text-left text-xs text-[#E9D5FF]">
                  <div className="flex items-center gap-2.5">
                    <Heart className="w-4 h-4 text-[#FF6FB5] shrink-0" />
                    <span>Handcrafted start-to-finish by Tamra in Perth, WA</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Gem className="w-4 h-4 text-[#00D4FF] shrink-0" />
                    <span>K9 optical crystal prisms, natural stones &amp; cotton cord</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Truck className="w-4 h-4 text-[#00FF9D] shrink-0" />
                    <span>AU$9.95 flat tracked Australia-wide shipping (Free $80+)</span>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 pt-1">
                  <BrandLogo logoUrl={settings.logoUrl} size="small" className="!w-14 !h-14" />
                  <div className="text-left">
                    <p className="font-display font-black uppercase text-sm tracking-wider text-[#FFD166]">
                      Tam&apos;s Dream World
                    </p>
                    <p className="text-xs text-[#7CF2C0] uppercase tracking-widest font-semibold">
                      Australian Handmade Studio
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Heading + Maker Story + Page Action Buttons */}
              <div className="lg:col-span-7 space-y-5 sm:space-y-6 text-center lg:text-left">
                <p className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#00D4FF]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF2E9A]" />
                  Meet The Maker
                </p>

                <h1 className="font-display font-black uppercase text-[clamp(2.1rem,5.5vw,3.75rem)] leading-tight heading-cosmic">
                  ABOUT TAMRA
                </h1>

                {hasCustomStory ? (
                  <div className="rounded-2xl bg-white/5 border border-[#FF6FB5]/35 p-5 sm:p-7 text-[#E9D5FF] text-sm sm:text-base lg:text-lg leading-relaxed whitespace-pre-line text-left">
                    {settings.aboutStory}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white/5 border border-[#00FF9D]/35 p-5 sm:p-7 space-y-3.5 text-left text-[#E9D5FF] text-sm sm:text-base leading-relaxed">
                    <p>
                      Hi, I&apos;m <strong className="text-white">Tamra</strong>, the maker
                      behind Tam&apos;s Dream World in Perth, Western Australia. Every dream
                      catcher, crystal sun catcher, and macrame wall hanging you see here is
                      made by hand by me from start to finish.
                    </p>
                    <p>
                      I wrap each hoop by hand, weave every web, and thread every bead, crystal
                      prism, and feather myself. Ready-made gallery pieces are packed safely and
                      posted from Perth within <strong className="text-white">1–3 business days</strong>{' '}
                      with tracked Australia Post delivery (<strong className="text-[#FFD166]">AU$9.95 flat rate</strong>,{' '}
                      <strong className="text-[#00FF9D]">FREE over AU$80</strong>), and custom colour orders take{' '}
                      <strong className="text-white">5–10 business days</strong> to weave before
                      Australia-wide dispatch.
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('home', { category: 'all', scrollToShop: true })
                    }
                    className="btn-neon-primary text-sm"
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    Browse The Shop
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('custom')}
                    className="btn-neon-green text-sm"
                  >
                    <Wand2 className="w-4 h-4 shrink-0" />
                    Order Custom Piece
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('contact')}
                    className="btn-neon-outline text-sm"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    Email Tamra Directly
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
