import React from 'react';
import {
  Sparkles,
  Sun,
  Moon,
  Wand2,
  Heart,
  Globe2,
  Gift,
  ShoppingBag,
  Users,
  MousePointerClick,
  Flame,
  ArrowUpRight,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type {
  PageView,
  ProductCategory,
  PublicAnalyticsSummary,
} from '../types';

interface HeroSectionProps {
  logoUrl?: string;
  analyticsSummary?: PublicAnalyticsSummary;
  onNavigate: (
    page: PageView,
    opts?: { category?: 'all' | ProductCategory; scrollToShop?: boolean },
  ) => void;
  onSelectTrendingProduct?: (productId: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  logoUrl,
  analyticsSummary,
  onNavigate,
  onSelectTrendingProduct,
}) => {
  const visitors = analyticsSummary?.totalVisitors ?? 0;
  const totalClicks = analyticsSummary?.totalProductClicks ?? 0;
  const topPiece = analyticsSummary?.topProducts?.[0] || null;

  return (
    <>
      {/* Hero Section */}
      <section
        id="home"
        className="relative pt-6 pb-10 sm:pt-12 sm:pb-16 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            {/* Brand Focal Logo — Appears First on Mobile (Compact) and Right on Desktop */}
            <div className="lg:col-span-5 lg:order-2 flex items-center justify-center">
              <BrandLogo
                logoUrl={logoUrl}
                size="hero"
                className="[&>div:last-child]:!w-44 [&>div:last-child]:!h-44 sm:[&>div:last-child]:!w-72 sm:[&>div:last-child]:!h-72 lg:[&>div:last-child]:!w-80 lg:[&>div:last-child]:!h-80 xl:[&>div:last-child]:!w-96 xl:[&>div:last-child]:!h-96"
              />
            </div>

            {/* Copy & Clear Primary / Secondary CTA Hierarchy */}
            <div className="lg:col-span-7 lg:order-1 text-center lg:text-left space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-display font-extrabold uppercase tracking-[0.22em] text-[#FFD166]">
                <Sparkles className="w-4 h-4 text-[#00FF9D]" />
                Welcome to
              </div>

              <h1 className="font-display font-black uppercase leading-[0.98] tracking-tight text-[clamp(2.35rem,7.2vw,4.5rem)] heading-cosmic">
                TAM&apos;S DREAM WORLD
              </h1>

              <p className="text-sm sm:text-lg lg:text-xl text-[#E9D5FF] max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Handmade{' '}
                <span className="text-[#00D4FF] font-bold">crystal sun catchers</span>,{' '}
                <span className="text-[#FF6FB5] font-bold">dream catchers</span>, and{' '}
                <span className="text-[#00FF9D] font-bold">macrame wall hangings</span>{' '}
                crafted by Tamra in Perth, Western Australia. Ready-to-ship pieces post in
                1–3 business days, or pick your own colours for a custom order.
              </p>

              {/* Primary + Secondary Hero CTAs (Clear Hierarchy, Mobile Full-Width Friendly) */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('home', { category: 'all', scrollToShop: true })
                  }
                  className="btn-neon-primary text-sm sm:text-base px-7"
                >
                  <ShoppingBag className="w-5 h-5 shrink-0" />
                  Shop All Creations
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('custom')}
                  className="btn-neon-green text-sm sm:text-base px-7"
                >
                  <Wand2 className="w-5 h-5 shrink-0" />
                  Order Custom Piece
                </button>
              </div>

              {/* Clean Quick-Jump Links (No Competing Neon Button Clutter) */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('home', { category: 'dream_catcher', scrollToShop: true })
                  }
                  className="min-h-[42px] px-4 py-2 rounded-full bg-white/5 hover:bg-[#00D4FF]/15 border border-[#00D4FF]/45 hover:border-[#00D4FF] text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Moon className="w-4 h-4 text-[#00D4FF] shrink-0" />
                  Dream Catchers
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onNavigate('home', { category: 'sun_catcher', scrollToShop: true })
                  }
                  className="min-h-[42px] px-4 py-2 rounded-full bg-white/5 hover:bg-[#FF2E9A]/15 border border-[#FF6FB5]/45 hover:border-[#FF2E9A] text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sun className="w-4 h-4 text-[#FF6FB5] shrink-0" />
                  Sun Catchers
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="min-h-[42px] px-4 py-2 rounded-full bg-white/5 hover:bg-[#FFD166]/15 border border-[#FFD166]/45 hover:border-[#FFD166] text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-[#FFD166] hover:text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Heart className="w-4 h-4 shrink-0" />
                  About Tamra
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Store Promises Trust Strip */}
      <section
        aria-label="Store promises"
        className="relative py-3 sm:py-4 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-6xl mx-auto rounded-[24px] p-[1.5px] bg-gradient-to-r from-[#FF2E9A] via-[#00D4FF] to-[#00FF9D] shadow-[0_0_26px_rgba(255,46,154,0.2)]">
          <div className="rounded-[22.5px] bg-[#0B0520]/96 px-4 sm:px-6 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <div className="flex items-center justify-center gap-3">
              <span className="w-9 h-9 rounded-full bg-[#FF2E9A]/20 border border-[#FF2E9A]/70 flex items-center justify-center shrink-0">
                <Heart className="w-4 h-4 text-[#FF6FB5]" />
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-xs sm:text-sm text-white">
                Handmade By Tamra
              </span>
            </div>

            <div className="flex items-center justify-center gap-3">
              <span className="w-9 h-9 rounded-full bg-[#00D4FF]/20 border border-[#00D4FF]/70 flex items-center justify-center shrink-0">
                <Gift className="w-4 h-4 text-[#00D4FF]" />
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-xs sm:text-sm text-white">
                1–3 Day Dispatch
              </span>
            </div>

            <div className="flex items-center justify-center gap-3">
              <span className="w-9 h-9 rounded-full bg-[#00FF9D]/20 border border-[#00FF9D]/70 flex items-center justify-center shrink-0">
                <Globe2 className="w-4 h-4 text-[#00FF9D]" />
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-xs sm:text-sm text-white">
                Ships From Perth, WA
              </span>
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-[#FFC439] text-[#003087] font-black text-xs tracking-tight shrink-0 shadow-[0_0_12px_rgba(255,196,57,0.45)]">
                PayPal
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-xs sm:text-sm text-white">
                AU$ PayPal Checkout
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Gallery Pulse Strip (Real Visitors + Product Clicks + Trending Piece) */}
      <section
        aria-label="Live store activity"
        className="relative py-2 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-6xl mx-auto rounded-2xl bg-[#08031A]/90 border border-white/12 px-4 sm:px-6 py-3 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 items-center">
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <Users className="w-4 h-4 text-[#00D4FF] shrink-0" />
            <div className="flex items-baseline gap-2">
              <span className="font-mono font-black text-base sm:text-lg text-white tabular-nums">
                {visitors.toLocaleString()}
              </span>
              <span className="text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF]/80">
                Site Visitors
              </span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 sm:border-x sm:border-white/10 sm:px-4">
            <MousePointerClick className="w-4 h-4 text-[#FF6FB5] shrink-0" />
            <div className="flex items-baseline gap-2">
              <span className="font-mono font-black text-base sm:text-lg text-white tabular-nums">
                {totalClicks.toLocaleString()}
              </span>
              <span className="text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF]/80">
                Product Clicks
              </span>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-end">
            {topPiece && topPiece.totalClicks > 0 ? (
              <button
                type="button"
                onClick={() => onSelectTrendingProduct?.(topPiece.productId)}
                className="inline-flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-[#FFD166] hover:text-white transition-colors cursor-pointer min-w-0 max-w-full"
              >
                <Flame className="w-4 h-4 text-[#FF2E9A] shrink-0" />
                <span className="truncate">
                  Top Piece: {topPiece.productName} ({topPiece.totalClicks})
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onNavigate('home', { category: 'all', scrollToShop: true })
                }
                className="inline-flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-[#7CF2C0] hover:text-white transition-colors cursor-pointer"
              >
                <Flame className="w-4 h-4 text-[#00FF9D] shrink-0" />
                <span>Explore Trending Creations</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </section>
    </>
  );
};
