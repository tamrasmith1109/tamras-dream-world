import React, { useMemo } from 'react';
import {
  Sparkles,
  Sun,
  Moon,
  Wand2,
  Heart,
  Truck,
  Gift,
  ShoppingBag,
  ShieldCheck,
} from 'lucide-react';
import {
  DEFAULT_PRODUCTS,
  formatProductPrice,
  STANDARD_AU_SHIPPING_AUD,
} from '../data/defaults';
import { getProductSlug } from '../utils/productSlug';
import type {
  PageView,
  Product,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

interface HeroSectionProps {
  logoUrl?: string;
  products?: Product[];
  settings?: StoreSettings;
  onNavigate: (
    page: PageView,
    opts?: {
      category?: ShopCategoryFilter;
      scrollToShop?: boolean;
      productSlug?: string;
    },
  ) => void;
  onOpenQuiz?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  products,
  settings,
  onNavigate,
  onOpenQuiz,
}) => {
  const catalog = products && products.length > 0 ? products : DEFAULT_PRODUCTS;

  const { primaryBestseller, secondaryBestseller, minPriceLabel } = useMemo(() => {
    const inStockItems = catalog.filter(
      (p) => p.inStock !== false && (p.stockCount ?? 1) > 0 && Boolean(p.imageUrl),
    );
    const pool = inStockItems.length > 0 ? inStockItems : catalog;

    const featuredSun =
      pool.find((p) => p.category === 'sun_catcher' && p.featured) ||
      pool.find((p) => p.category === 'sun_catcher') ||
      pool[0];
    const featuredDream =
      pool.find(
        (p) =>
          p.category === 'dream_catcher' &&
          p.featured &&
          p.id !== featuredSun?.id,
      ) ||
      pool.find(
        (p) => p.category === 'dream_catcher' && p.id !== featuredSun?.id,
      ) ||
      pool[1] ||
      pool[0];

    let lowest = Infinity;
    for (const p of pool) {
      const n =
        typeof p.priceAUD === 'number' && p.priceAUD > 0
          ? p.priceAUD
          : Number(String(p.price || '').replace(/[^0-9.]/g, ''));
      if (Number.isFinite(n) && n > 0 && n < lowest) {
        lowest = n;
      }
    }
    const sym = settings?.currencySymbol || 'AU$';
    const minLabel =
      Number.isFinite(lowest) && lowest < Infinity
        ? `From ${sym}${Math.floor(lowest)}`
        : `From ${sym}35`;

    return {
      primaryBestseller: featuredSun,
      secondaryBestseller: featuredDream,
      minPriceLabel: minLabel,
    };
  }, [catalog, settings?.currencySymbol]);

  const primaryPrice =
    primaryBestseller && settings
      ? formatProductPrice(primaryBestseller.price, settings).label
      : primaryBestseller
        ? `AU$${Number(primaryBestseller.price || 45).toFixed(2)}`
        : 'AU$45.00';

  const secondaryPrice =
    secondaryBestseller && settings
      ? formatProductPrice(secondaryBestseller.price, settings).label
      : secondaryBestseller
        ? `AU$${Number(secondaryBestseller.price || 45).toFixed(2)}`
        : 'AU$45.00';

  return (
    <>
      {/* Product-First Hero Section (Shows Real Handmade Bestseller Above the Fold on Mobile & Desktop) */}
      <section
        id="home"
        className="relative pt-5 pb-8 sm:pt-10 sm:pb-14 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            {/* Bestseller Product Showcase — Appears First on Mobile, Right on Desktop */}
            <div className="lg:col-span-5 lg:order-2">
              {primaryBestseller && (
                <div className="grid grid-cols-12 gap-3 items-end max-w-md mx-auto lg:max-w-none">
                  {/* Primary Bestseller Card */}
                  <a
                    href={`/product/${getProductSlug(primaryBestseller)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('product', {
                        productSlug: getProductSlug(primaryBestseller),
                      });
                    }}
                    className="col-span-8 group relative rounded-2xl overflow-hidden border border-[#00D4FF]/55 bg-[#0D0624] shadow-[0_12px_36px_rgba(0,0,0,0.55),0_0_24px_rgba(0,212,255,0.2)] block"
                  >
                    <div className="aspect-[4/5] w-full overflow-hidden bg-[#0A041A]">
                      <img
                        src={primaryBestseller.imageUrl}
                        alt={primaryBestseller.imageAltText || primaryBestseller.name}
                        loading="eager"
                        fetchPriority="high"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-2.5 sm:p-3 bg-gradient-to-t from-[#070312] via-[#0A041C]/95 to-[#0A041C]/85 border-t border-white/10">
                      <p className="text-[10px] font-display font-bold uppercase tracking-wider text-[#00FF9D]">
                        Perth Bestseller · {primaryPrice}
                      </p>
                      <p className="font-display font-extrabold text-xs sm:text-sm text-white leading-snug line-clamp-1 group-hover:text-[#00D4FF] transition-colors">
                        {primaryBestseller.name}
                      </p>
                    </div>
                  </a>

                  {/* Secondary Bestseller Card */}
                  {secondaryBestseller && (
                    <a
                      href={`/product/${getProductSlug(secondaryBestseller)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('product', {
                          productSlug: getProductSlug(secondaryBestseller),
                        });
                      }}
                      className="col-span-4 group relative rounded-2xl overflow-hidden border border-[#FF6FB5]/50 bg-[#0D0624] shadow-[0_10px_28px_rgba(0,0,0,0.5)] block"
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden bg-[#0A041A]">
                        <img
                          src={secondaryBestseller.imageUrl}
                          alt={
                            secondaryBestseller.imageAltText ||
                            secondaryBestseller.name
                          }
                          loading="eager"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-2 bg-[#0A041C]/95 border-t border-white/10">
                        <p className="text-[10px] font-display font-black text-[#FFD166] tabular-nums">
                          {secondaryPrice}
                        </p>
                        <p className="font-display font-bold text-[11px] text-white/90 leading-tight line-clamp-1">
                          {secondaryBestseller.name}
                        </p>
                      </div>
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Copy & Clear Primary / Secondary CTA Hierarchy */}
            <div className="lg:col-span-7 lg:order-1 text-center lg:text-left space-y-4 sm:space-y-5">
              <div className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-x-2.5 gap-y-1 text-xs sm:text-sm font-display font-extrabold uppercase tracking-[0.16em] text-[#FFD166]">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#00FF9D]" />
                  Handmade in Perth, WA
                </span>
                <span className="text-white/35" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#00FF9D]">{minPriceLabel}</span>
              </div>

              <h1 className="font-display font-black uppercase leading-[1.0] tracking-tight text-[clamp(2rem,6.5vw,4.15rem)] heading-cosmic">
                TAM&apos;S DREAM WORLD
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-[#E9D5FF] max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                One-of-a-kind{' '}
                <span className="text-[#00D4FF] font-bold">K9 crystal sun catchers</span>,{' '}
                <span className="text-[#FF6FB5] font-bold">dream catchers</span>, and{' '}
                <span className="text-[#00FF9D] font-bold">macrame wall hangings</span>{' '}
                crafted by Tamra in Perth. Dispatched in 1–3 business days with{' '}
                <strong className="text-[#FFD166]">
                  AU${STANDARD_AU_SHIPPING_AUD.toFixed(2)} flat tracked AU shipping
                </strong>{' '}
                (FREE over AU$80).
              </p>

              {/* Primary + Secondary Hero CTAs */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('home', { category: 'all', scrollToShop: true })
                  }
                  className="btn-neon-primary text-sm sm:text-base px-7"
                >
                  <ShoppingBag className="w-5 h-5 shrink-0" />
                  Shop Ready-to-Ship ({minPriceLabel})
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

              {/* Clean Category & Quiz Jump Links */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('home', { category: 'dream_catcher', scrollToShop: true })
                  }
                  className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-[#00D4FF]/15 border border-[#00D4FF]/45 hover:border-[#00D4FF] text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Moon className="w-3.5 h-3.5 text-[#00D4FF] shrink-0" />
                  Dream Catchers
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onNavigate('home', { category: 'sun_catcher', scrollToShop: true })
                  }
                  className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-[#FF2E9A]/15 border border-[#FF6FB5]/45 hover:border-[#FF2E9A] text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sun className="w-3.5 h-3.5 text-[#FF6FB5] shrink-0" />
                  Sun Catchers
                </button>

                {onOpenQuiz && (
                  <button
                    type="button"
                    onClick={onOpenQuiz}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#7B2FFF]/20 hover:bg-[#FF2E9A]/20 border border-[#00FF9D]/55 hover:border-[#FF6FB5] text-xs font-display font-bold uppercase tracking-wider text-[#7CF2C0] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#00FF9D] shrink-0" />
                    Piece Finder Quiz
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Transparent Store Promises & Shipping Rate Trust Strip */}
      <section
        aria-label="Store promises"
        className="relative py-2.5 sm:py-3.5 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-6xl mx-auto rounded-[22px] p-[1.5px] bg-gradient-to-r from-[#FF2E9A] via-[#00D4FF] to-[#00FF9D] shadow-[0_0_22px_rgba(255,46,154,0.18)]">
          <div className="rounded-[20.5px] bg-[#0B0520]/96 px-4 sm:px-6 py-3.5 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="flex items-center justify-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#FF2E9A]/20 border border-[#FF2E9A]/70 flex items-center justify-center shrink-0">
                <Heart className="w-4 h-4 text-[#FF6FB5]" />
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-[11px] sm:text-xs text-white leading-tight">
                Handmade in Perth
              </span>
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#00FF9D]/20 border border-[#00FF9D]/70 flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4 text-[#00FF9D]" />
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-[11px] sm:text-xs text-white leading-tight">
                AU$9.95 Flat · Free $80+
              </span>
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#00D4FF]/20 border border-[#00D4FF]/70 flex items-center justify-center shrink-0">
                <Gift className="w-4 h-4 text-[#00D4FF]" />
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-[11px] sm:text-xs text-white leading-tight">
                1–3 Day Dispatch
              </span>
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#FFD166]/20 border border-[#FFD166]/70 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#FFD166]" />
              </span>
              <span className="font-display font-extrabold uppercase tracking-wider text-[11px] sm:text-xs text-white leading-tight">
                PayPal Protected
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
