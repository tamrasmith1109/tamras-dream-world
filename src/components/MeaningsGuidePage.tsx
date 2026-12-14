import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Gift,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { formatProductPrice } from '../data/defaults';
import {
  getMatchingProductsForMeaning,
  MEANING_ENTRIES,
  type MeaningGroup,
} from '../data/meaningsData';
import { getProductSlug } from '../utils/productSlug';
import type {
  AnalyticsProductAction,
  PageView,
  Product,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

interface MeaningsGuidePageProps {
  products: Product[];
  settings: StoreSettings;
  onNavigate: (
    page: PageView,
    opts?: {
      category?: ShopCategoryFilter;
      scrollToShop?: boolean;
      productSlug?: string;
    },
  ) => void;
  onTrackProductClick?: (product: Product, action: AnalyticsProductAction) => void;
}

export const MeaningsGuidePage: React.FC<MeaningsGuidePageProps> = ({
  products,
  settings,
  onNavigate,
  onTrackProductClick,
}) => {
  const [query, setQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState<'all' | MeaningGroup>('all');

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MEANING_ENTRIES.filter((entry) => {
      if (activeGroup !== 'all' && entry.group !== activeGroup) return false;
      if (!q) return true;
      const hay = [
        entry.title,
        entry.subtitle,
        entry.symbolism,
        entry.bestPlacement,
        entry.groupLabel,
        ...entry.giftOccasions,
        ...entry.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query, activeGroup]);

  return (
    <section
      aria-labelledby="meanings-guide-heading"
      className="relative py-8 sm:py-12 px-3.5 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Back & Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home', { category: 'all', scrollToShop: true })}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-[#00D4FF]/45 hover:border-[#FF2E9A] text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#00D4FF]" />
            Back to Full Gallery
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-[#E9D5FF]/75 font-display uppercase tracking-wider"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="hover:text-[#00D4FF]"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-[#FFD166] font-bold">Crystal &amp; Colour Meanings</span>
          </nav>
        </div>

        {/* Hero Header */}
        <header className="cosmic-panel p-6 sm:p-8 lg:p-10 space-y-5 border-[#7B2FFF]/45">
          <div className="space-y-2.5 max-w-3xl">
            <p className="text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#7CF2C0]">
              Symbolism Encyclopedia · Perth Handmade Materials &amp; Motifs
            </p>
            <h1
              id="meanings-guide-heading"
              className="font-display font-black uppercase text-2xl sm:text-4xl lg:text-5xl heading-cosmic leading-tight"
            >
              CRYSTAL, COLOUR &amp; SYMBOL MEANING GUIDE
            </h1>
            <p className="text-sm sm:text-base text-[#E9D5FF] leading-relaxed">
              Explore the meaning behind K9 crystal prisms, amethyst, rose quartz, copper Trees of
              Life, celestial moons, and every dreamcatcher colour palette in Tamra&apos;s collection—and
              jump straight to matching ready-to-ship pieces.
            </p>
          </div>

          {/* Search & Interactive Filter Controls */}
          <div className="flex flex-col md:flex-row gap-3 pt-1">
            <div className="relative flex-1 max-w-lg">
              <Search className="w-4 h-4 text-[#00D4FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search amethyst, rose quartz, owl, sage green, housewarming..."
                aria-label="Search crystal, colour, or symbol meanings"
                className="cosmic-input !pl-10 !py-2.5"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `All (${MEANING_ENTRIES.length})` },
                  { id: 'crystals', label: 'Crystals & Materials' },
                  { id: 'motifs', label: 'Motifs & Charms' },
                  { id: 'colours', label: 'Dreamcatcher Colours' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveGroup(tab.id)}
                  className={`min-h-[42px] px-4 py-2 rounded-full text-xs font-display font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    activeGroup === tab.id
                      ? 'bg-[#00D4FF] text-[#070312] shadow-[0_0_16px_rgba(0,212,255,0.45)]'
                      : 'bg-white/5 border border-white/15 text-[#E9D5FF] hover:border-[#00D4FF]/60 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Meaning Cards Grid */}
        <div className="space-y-6">
          {filteredEntries.map((entry) => {
            const matched = getMatchingProductsForMeaning(entry, products, 4);
            return (
              <article
                key={entry.id}
                id={entry.id}
                className="cosmic-card p-5 sm:p-7 space-y-5"
                style={{ borderColor: `${entry.accentHex}55` }}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-3xl">
                    <p className="text-xs font-medium text-[#E9D5FF]/70">
                      <span style={{ color: entry.accentHex }} className="font-bold">
                        {entry.groupLabel}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{entry.subtitle}</span>
                    </p>
                    <h2 className="font-display font-black uppercase text-xl sm:text-2xl text-white">
                      {entry.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#E9D5FF] leading-relaxed">
                      {entry.symbolism}
                    </p>
                  </div>

                  <div className="lg:w-80 shrink-0 space-y-2.5 text-xs sm:text-sm text-[#E9D5FF]/90 pt-2 lg:pt-0 lg:pl-6 lg:border-l border-white/10">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" />
                      <div>
                        <span className="block font-display font-bold uppercase text-[11px] tracking-wider text-[#00D4FF]">
                          Best Room Placement
                        </span>
                        <span>{entry.bestPlacement}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Gift className="w-4 h-4 text-[#FF6FB5] shrink-0 mt-0.5" />
                      <div>
                        <span className="block font-display font-bold uppercase text-[11px] tracking-wider text-[#FF6FB5]">
                          Ideal Gift For
                        </span>
                        <span>{entry.giftOccasions.join(' · ')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Matching Handmade Pieces */}
                {matched.length > 0 && (
                  <div className="pt-4 border-t border-white/10 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-extrabold uppercase text-xs tracking-[0.16em] text-[#7CF2C0]">
                        Matching Handmade Pieces ({matched.length})
                      </h3>
                      <a
                        href="/visualizer"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate('visualizer');
                        }}
                        className="text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] inline-flex items-center gap-1"
                      >
                        Try in Room Visualizer
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {matched.map((prod) => {
                        const slug = getProductSlug(prod);
                        const priceText = formatProductPrice(prod.price, settings).label;
                        return (
                          <a
                            key={prod.id}
                            href={`/product/${slug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onTrackProductClick?.(prod, 'view');
                              onNavigate('product', { productSlug: slug });
                            }}
                            className="group rounded-2xl overflow-hidden bg-[#0B0420] border border-white/12 hover:border-[#00D4FF]/70 transition-all flex flex-col"
                          >
                            <div className="aspect-[3/4] w-full overflow-hidden bg-[#070312]">
                              <img
                                src={prod.imageUrl}
                                alt={prod.imageAltText || prod.name}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            </div>
                            <div className="p-2.5 space-y-1 flex-1 flex flex-col justify-between">
                              <p className="font-display font-bold text-xs sm:text-[13px] text-white group-hover:text-[#00D4FF] leading-snug line-clamp-2">
                                {prod.name}
                              </p>
                              <p className="text-xs font-display font-black text-[#FFD166] tabular-nums">
                                {priceText} AUD
                              </p>
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          {filteredEntries.length === 0 && (
            <div className="cosmic-panel p-10 text-center space-y-3">
              <p className="text-base font-display font-bold text-white">
                No crystal, motif, or colour matched &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveGroup('all');
                }}
                className="btn-neon-blue text-xs"
              >
                Show All {MEANING_ENTRIES.length} Meanings
              </button>
            </div>
          )}
        </div>

        {/* Bottom Custom CTA */}
        <div className="cosmic-panel p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-[#FF2E9A]/45">
          <div className="space-y-1">
            <p className="text-xs font-display font-extrabold uppercase tracking-[0.18em] text-[#FFD166] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FF2E9A]" />
              Combine Your Favourite Meaning &amp; Colour
            </p>
            <h2 className="font-display font-black uppercase text-xl sm:text-2xl text-white">
              Want a Custom Crystal &amp; Colour Combination?
            </h2>
            <p className="text-sm text-[#E9D5FF]/85">
              Mix your favourite frame shape, colour palette, and crystal accent in our Custom Order
              Builder starting from AU$45.
            </p>
          </div>
          <a
            href="/hint"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('hint');
            }}
            className="btn-neon-primary text-xs shrink-0"
          >
            Open Custom Builder
          </a>
        </div>
      </div>
    </section>
  );
};
