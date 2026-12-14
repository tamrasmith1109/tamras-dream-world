import React, { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  ShoppingCart,
  Sparkles,
  Ruler,
  Palette,
  X,
  Eye,
  Wand2,
  ChevronDown,
  Search,
  ArrowUpDown,
  Check,
  Gem,
  Share2,
} from 'lucide-react';
import type {
  AnalyticsProductAction,
  CartItem,
  PageView,
  Product,
  PublicAnalyticsSummary,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';
import { categoryLabel, formatProductPrice } from '../data/defaults';
import { getProductSlug } from '../utils/productSlug';
import {
  buildPinterestPinUrl,
  shareOrCopyProductLink,
} from '../utils/shareLinks';

interface ShopSectionProps {
  products: Product[];
  settings: StoreSettings;
  cart: CartItem[];
  selectedCategory: ShopCategoryFilter;
  onSelectCategory: (cat: ShopCategoryFilter) => void;
  onNavigate: (
    page: PageView,
    options?: {
      category?: ShopCategoryFilter;
      scrollToShop?: boolean;
      productSlug?: string;
    },
  ) => void;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, qty?: number) => void;
  onBuyNowWithPayPal: (product: Product, qty?: number) => void;
  analyticsSummary?: PublicAnalyticsSummary;
  onTrackProductClick?: (product: Product, action: AnalyticsProductAction) => void;
  focusedProductId?: string | null;
  onClearFocusedProduct?: () => void;
}

type SortOption = 'featured' | 'popular' | 'price_asc' | 'price_desc' | 'name_asc';

const INITIAL_PAGE_SIZE = 12;
const LOAD_MORE_STEP = 12;

const COLOUR_FILTERS: Array<{ id: string; label: string; dot: string }> = [
  { id: 'all', label: 'All Colours', dot: 'linear-gradient(135deg,#FF2E9A,#00D4FF,#00FF9D)' },
  { id: 'pink', label: 'Pink', dot: '#FF6FB5' },
  { id: 'purple', label: 'Purple', dot: '#A855F7' },
  { id: 'blue', label: 'Blue', dot: '#00D4FF' },
  { id: 'green', label: 'Green', dot: '#00FF9D' },
  { id: 'rainbow', label: 'Rainbow', dot: 'linear-gradient(90deg,#EF4444,#F59E0B,#10B981,#3B82F6,#A855F7)' },
  { id: 'white_neutral', label: 'White / Neutral', dot: 'linear-gradient(135deg,#F8FAFC,#D6C2A3)' },
  { id: 'black_red', label: 'Black / Red', dot: 'linear-gradient(135deg,#111827 50%,#EF4444 50%)' },
];

function parseNumericPrice(product: Product): number | null {
  if (typeof product.priceAUD === 'number' && Number.isFinite(product.priceAUD) && product.priceAUD > 0) {
    return product.priceAUD;
  }
  const num = Number((product.price || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : null;
}

function isCrystalOrGemPiece(product: Product): boolean {
  if (product.isCrystalGem) return true;
  const hay = `${product.materials} ${product.name}`.toLowerCase();
  return (
    hay.includes('k9') ||
    hay.includes('amethyst') ||
    hay.includes('rose quartz') ||
    hay.includes('aura quartz') ||
    hay.includes('crystal prism') ||
    hay.includes('agate')
  );
}

function matchesColourFilter(product: Product, colourId: string): boolean {
  if (colourId === 'all') return true;
  const combinedTags = [
    ...(product.colorTags || []),
    ...(product.colourTags || []),
    ...product.colours.split(/[,/—]+/),
  ].map((t) => t.trim().toLowerCase());

  return combinedTags.some((tag) => {
    if (colourId === 'pink') {
      return tag.includes('pink') || tag.includes('rose') || tag.includes('blush');
    }
    if (colourId === 'purple') {
      return tag.includes('purple') || tag.includes('lavender') || tag.includes('violet') || tag.includes('amethyst') || tag.includes('lilac');
    }
    if (colourId === 'blue') {
      return tag.includes('blue') || tag.includes('aqua') || tag.includes('teal') || tag.includes('turquoise') || tag.includes('cyan') || tag.includes('sapphire');
    }
    if (colourId === 'green') {
      return tag.includes('green') || tag.includes('mint') || tag.includes('sage') || tag.includes('emerald');
    }
    if (colourId === 'rainbow') {
      return tag.includes('rainbow') || tag.includes('multi') || tag.includes('chakra');
    }
    if (colourId === 'white_neutral') {
      return (
        tag === 'white/neutral' ||
        tag.includes('white') ||
        tag.includes('cream') ||
        tag.includes('ivory') ||
        tag.includes('beige') ||
        tag.includes('brown') ||
        tag.includes('tan') ||
        tag.includes('oat')
      );
    }
    if (colourId === 'black_red') {
      return (
        tag === 'black/red' ||
        tag.includes('black') ||
        tag.includes('obsidian') ||
        tag.includes('charcoal') ||
        tag.includes('red') ||
        tag.includes('crimson') ||
        tag.includes('burgundy')
      );
    }
    return tag.includes(colourId);
  });
}

export const ShopSection: React.FC<ShopSectionProps> = ({
  products,
  settings,
  cart,
  selectedCategory,
  onSelectCategory,
  onNavigate,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onBuyNowWithPayPal,
  analyticsSummary,
  onTrackProductClick,
  focusedProductId,
  onClearFocusedProduct,
}) => {
  const [selectedColour, setSelectedColour] = useState<string>('all');
  const [quickQuery, setQuickQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_PAGE_SIZE);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);

  const handleShareCard = async (product: Product) => {
    const result = await shareOrCopyProductLink(product, settings);
    if (result !== 'failed') {
      setCopiedProductId(product.id);
      window.setTimeout(() => {
        setCopiedProductId((curr) => (curr === product.id ? null : curr));
      }, 2200);
    }
  };

  const categoryCounts = useMemo(() => {
    let sun = 0;
    let dream = 0;
    let crystal = 0;
    for (const p of products) {
      if (p.category === 'sun_catcher') sun++;
      else if (p.category === 'dream_catcher') dream++;
      if (isCrystalOrGemPiece(p)) crystal++;
    }
    return {
      all: products.length,
      dream_catcher: dream,
      sun_catcher: sun,
      crystal_gem: crystal,
    };
  }, [products]);

  const cartQtyByProductId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      if (!item.isCustom && item.productId) {
        map[item.productId] = (map[item.productId] || 0) + item.quantity;
      }
    }
    return map;
  }, [cart]);

  useEffect(() => {
    setVisibleCount(INITIAL_PAGE_SIZE);
  }, [selectedCategory, selectedColour, quickQuery, sortBy]);

  const filteredProducts = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    const base = products.filter((p) => {
      if (selectedCategory === 'dream_catcher' && p.category !== 'dream_catcher') return false;
      if (selectedCategory === 'sun_catcher' && p.category !== 'sun_catcher') return false;
      if (selectedCategory === 'crystal_gem' && !isCrystalOrGemPiece(p)) return false;
      if (selectedCategory === 'custom' && p.category !== 'custom') return false;
      if (!matchesColourFilter(p, selectedColour)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.colours.toLowerCase().includes(q) ||
        (p.colorTags || []).some((t) => t.toLowerCase().includes(q)) ||
        (p.colourTags || []).some((t) => t.toLowerCase().includes(q)) ||
        p.materials.toLowerCase().includes(q) ||
        p.size.toLowerCase().includes(q) ||
        p.details.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'featured') return base;
    const sorted = [...base];
    const clickMap = analyticsSummary?.productClicks || {};
    if (sortBy === 'popular') {
      sorted.sort((a, b) => (clickMap[b.id] || 0) - (clickMap[a.id] || 0));
    } else if (sortBy === 'name_asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => {
        const pa = parseNumericPrice(a) ?? Number.MAX_SAFE_INTEGER;
        const pb = parseNumericPrice(b) ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => {
        const pa = parseNumericPrice(a) ?? -1;
        const pb = parseNumericPrice(b) ?? -1;
        return pb - pa;
      });
    }
    return sorted;
  }, [products, selectedCategory, selectedColour, quickQuery, sortBy, analyticsSummary?.productClicks]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount],
  );

  const remainingCount = Math.max(0, filteredProducts.length - visibleProducts.length);
  const hasActiveFilters =
    selectedCategory !== 'all' || selectedColour !== 'all' || quickQuery.trim() !== '';

  const openDetail = (product: Product) => {
    onTrackProductClick?.(product, 'view');
    onNavigate('product', { productSlug: getProductSlug(product) });
  };

  useEffect(() => {
    if (!focusedProductId) return;
    const target = products.find((p) => p.id === focusedProductId);
    if (target) {
      onNavigate('product', { productSlug: getProductSlug(target) });
    }
    onClearFocusedProduct?.();
  }, [focusedProductId, products, onNavigate, onClearFocusedProduct]);

  const markImageBroken = (id: string) => {
    setBrokenImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const filterTabs: Array<{
    id: ShopCategoryFilter;
    label: string;
    count: number;
    icon?: boolean;
  }> = [
    { id: 'all', label: 'All', count: categoryCounts.all },
    { id: 'dream_catcher', label: 'Dream Catchers', count: categoryCounts.dream_catcher },
    { id: 'sun_catcher', label: 'Sun Catchers', count: categoryCounts.sun_catcher },
    {
      id: 'crystal_gem',
      label: 'Crystal & Gem',
      count: categoryCounts.crystal_gem,
      icon: true,
    },
    { id: 'custom', label: 'Custom Orders', count: 0 },
  ];

  return (
    <section id="shop" className="relative py-12 sm:py-16 px-3.5 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section Heading + Reusable Perth Studio Trust Strip */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-7">
          <p className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#FF6FB5]">
            <Sparkles className="w-3.5 h-3.5 text-[#00FF9D]" />
            Handmade by Tamra in Perth, WA
          </p>
          <h2 className="font-display font-black uppercase text-[clamp(1.9rem,5vw,3.3rem)] leading-tight heading-cosmic">
            SHOP THE DREAM GALLERY
          </h2>
          <p className="text-[#E9D5FF] text-sm sm:text-base max-w-2xl mx-auto">
            Filter by style, colour palette, or price to find your piece. Every creation is
            knotted and finished by hand in Perth with tracked Australia-wide shipping (free over{' '}
            <span className="text-[#00FF9D] font-bold">AU$80</span>).
          </p>
        </div>

        {/* Category Tabs: All | Dream Catchers | Sun Catchers | Crystal & Gem Pieces */}
        <div className="flex items-center sm:justify-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-2 mb-4 -mx-1 px-1">
          {filterTabs.map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectCategory(tab.id)}
                className={`shrink-0 whitespace-nowrap min-h-[44px] px-4 sm:px-5 py-2 rounded-full font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-gradient-to-r from-[#FF2E9A] via-[#B32EFF] to-[#00D4FF] border-white/60 text-white shadow-[0_0_20px_rgba(255,46,154,0.45)]'
                    : 'bg-[#0D0522]/90 border-[#00D4FF]/45 text-[#E9D5FF] hover:border-[#FF2E9A] hover:text-white'
                }`}
              >
                {tab.icon && <Gem className="w-3.5 h-3.5 shrink-0" />}
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-white/90' : 'text-[#7CF2C0]/90'
                  }`}
                >
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Bar + Price Sort Dropdown + Curated Colour Filter */}
        <div className="mb-8 space-y-4">
          <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3">
            <div className="sm:col-span-8 relative">
              <Search className="w-4 h-4 text-[#00D4FF] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search dreamcatchers, suncatchers, K9 crystal, amethyst, star..."
                aria-label="Search products"
                className="cosmic-input !py-2.5 !pl-11 !pr-10 !rounded-full text-sm"
              />
              {quickQuery && (
                <button
                  type="button"
                  onClick={() => setQuickQuery('')}
                  aria-label="Clear search filter"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#FF6FB5] hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="sm:col-span-4 relative">
              <ArrowUpDown className="w-4 h-4 text-[#00FF9D] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products by price or popularity"
                className="cosmic-input !py-2.5 !pl-10 !pr-4 !rounded-full text-sm appearance-none cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="popular">Sort: Most Clicked</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          {/* Colour Filter Strip */}
          <div className="flex items-center sm:flex-wrap sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
            {COLOUR_FILTERS.map((cf) => {
              const active = selectedColour === cf.id;
              return (
                <button
                  key={cf.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedColour(cf.id)}
                  className={`shrink-0 whitespace-nowrap min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-display font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#FF2E9A]/35 via-[#7B2FFF]/40 to-[#00D4FF]/35 border-[#00FF9D] text-white shadow-[0_0_12px_rgba(0,255,157,0.4)]'
                      : 'bg-[#0B041D]/85 border-white/15 text-[#E9D5FF]/90 hover:border-[#FF6FB5]/70 hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full border border-white/50 shrink-0"
                    style={{ background: cf.dot }}
                  />
                  {cf.label}
                </button>
              );
            })}
          </div>

          {/* Quiet Unboxed Result Summary + Reset */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#7CF2C0]/90 font-display font-semibold tracking-wider uppercase tabular-nums">
            <span>
              Showing {visibleProducts.length} of {filteredProducts.length} handmade pieces
            </span>
            {hasActiveFilters && (
              <>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('all');
                    setSelectedColour('all');
                    setQuickQuery('');
                    setSortBy('featured');
                  }}
                  className="text-[#FF6FB5] hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  Reset Filters
                </button>
              </>
            )}
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="cosmic-panel p-8 sm:p-10 text-center max-w-xl mx-auto space-y-5">
            <Wand2 className="w-10 h-10 text-[#00FF9D] mx-auto" />
            <h3 className="font-display font-extrabold uppercase text-2xl heading-cosmic">
              No Matching Pieces Found
            </h3>
            <p className="text-[#E9D5FF] text-sm sm:text-base">
              Try clearing your colour or search filter, or request a custom handmade piece
              crafted in your favourite colour palette.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('all');
                  setSelectedColour('all');
                  setQuickQuery('');
                }}
                className="btn-neon-blue text-sm"
              >
                Show All Pieces
              </button>
              <button
                type="button"
                onClick={() => onNavigate('custom')}
                className="btn-neon-outline text-sm"
              >
                <Wand2 className="w-4 h-4" />
                Request Custom Piece
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
              {visibleProducts.map((product, index) => {
                const isLiked = wishlistIds.includes(product.id);
                const priceInfo = formatProductPrice(product.price, settings);
                const stockCount =
                  typeof product.stockCount === 'number'
                    ? product.stockCount
                    : product.inStock === false
                      ? 0
                      : 1;
                const outOfStock = product.inStock === false || stockCount <= 0;
                const inCartQty = cartQtyByProductId[product.id] || 0;
                const imgBroken = Boolean(brokenImages[product.id]) || !product.imageUrl;

                const productSlug = getProductSlug(product);
                const productHref = `/product/${productSlug}`;

                return (
                  <article
                    key={product.id}
                    className="cosmic-card flex flex-col overflow-hidden group rounded-2xl"
                  >
                    {/* Portrait Product Image Frame */}
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0A041A] border-b border-[#7B2FFF]/35">
                      <a
                        href={productHref}
                        onClick={(e) => {
                          e.preventDefault();
                          openDetail(product);
                        }}
                        className="block w-full h-full cursor-pointer text-left"
                        aria-label={`View details for ${product.name}`}
                      >
                        {imgBroken ? (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#FF2E9A]/25 via-[#180A38] to-[#00D4FF]/20">
                            <Sparkles className="w-7 h-7 text-[#FFD166] mb-2" />
                            <span className="font-display font-bold text-xs text-white/90 line-clamp-2">
                              {product.name}
                            </span>
                          </div>
                        ) : (
                          <img
                            src={product.imageUrl}
                            alt={product.imageAltText || product.name}
                            loading={index < 4 ? 'eager' : 'lazy'}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => markImageBroken(product.id)}
                            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                              outOfStock ? 'opacity-65 grayscale-[30%]' : ''
                            }`}
                          />
                        )}
                      </a>

                      {/* Only show Sold Out tag on photo when out of stock */}
                      {outOfStock && (
                        <span className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full text-[10px] font-display font-black uppercase tracking-wider bg-[#070312]/92 text-[#FF6FB5] border border-[#FF2E9A]">
                          Sold Out
                        </span>
                      )}

                      {/* Top-right Save/Heart Button (40px touch target) */}
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label={
                          isLiked
                            ? `Remove ${product.name} from favourites`
                            : `Save ${product.name} to favourites`
                        }
                        className={`absolute top-2 right-2 w-10 h-10 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                          isLiked
                            ? 'bg-[#FF2E9A] border-white text-white shadow-[0_0_16px_rgba(255,46,154,0.9)]'
                            : 'bg-[#070312]/80 border-[#FF6FB5]/55 text-[#FF6FB5] hover:bg-[#FF2E9A]/25'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    {/* Uniform Merchandised Card Body */}
                    <div className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between gap-2.5">
                      <div className="space-y-1.5">
                        {/* Clean Unboxed Category Kicker + Subtle Stock Status */}
                        <p className="text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF]/90 truncate">
                          {categoryLabel(product.category)}
                          {!outOfStock && (
                            <span className="text-[#7CF2C0]/80"> · {stockCount} Avail</span>
                          )}
                        </p>

                        <a
                          href={productHref}
                          onClick={(e) => {
                            e.preventDefault();
                            openDetail(product);
                          }}
                          className="text-left block w-full cursor-pointer"
                        >
                          <h3 className="font-display font-extrabold text-[13px] sm:text-sm text-white group-hover:text-[#00D4FF] transition-colors leading-snug line-clamp-2 min-h-[2.4em]">
                            {product.name}
                          </h3>
                        </a>

                        <div className="space-y-0.5 text-[11px] text-[#E9D5FF]/85">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Palette className="w-3 h-3 text-[#FF6FB5] shrink-0" />
                            <span className="truncate">{product.colours}</span>
                          </div>
                          <div className="hidden sm:flex items-center gap-1.5 min-w-0">
                            <Ruler className="w-3 h-3 text-[#00D4FF] shrink-0" />
                            <span className="truncate">{product.dimensions || product.size}</span>
                          </div>
                        </div>
                      </div>

                      {/* Price Baseline + Touch-Friendly CTA */}
                      <div className="pt-2.5 border-t border-white/10 space-y-2">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display font-black text-sm sm:text-base text-[#FFD166] tabular-nums">
                            {priceInfo.label}
                          </span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <a
                              href={buildPinterestPinUrl(product, settings)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Save ${product.name} to Pinterest`}
                              aria-label={`Save ${product.name} to Pinterest`}
                              className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[#E9D5FF]/75 hover:text-[#FF6FB5] hover:bg-white/10 transition-colors"
                            >
                              <svg
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                aria-hidden="true"
                                className="w-3.5 h-3.5"
                              >
                                <path d="M12.017 2C6.486 2 2 6.486 2 12.017c0 4.242 2.636 7.868 6.356 9.318-.088-.792-.167-2.008.035-2.872.182-.781 1.175-4.978 1.175-4.978s-.3-.6-.3-1.487c0-1.393.808-2.433 1.814-2.433.855 0 1.268.642 1.268 1.412 0 .86-.548 2.146-.831 3.338-.236.999.501 1.813 1.486 1.813 1.784 0 3.155-1.881 3.155-4.596 0-2.403-1.727-4.083-4.192-4.083-2.856 0-4.532 2.142-4.532 4.356 0 .863.332 1.788.747 2.291.082.1.094.187.07.289-.076.316-.246.999-.28 1.138-.044.184-.146.223-.337.134-1.258-.586-2.044-2.426-2.044-3.904 0-3.178 2.309-6.096 6.658-6.096 3.495 0 6.212 2.491 6.212 5.82 0 3.473-2.189 6.268-5.229 6.268-1.021 0-1.981-.531-2.309-1.158l-.628 2.395c-.228.875-.843 1.972-1.254 2.641.945.292 1.946.45 2.987.45 5.531 0 10.017-4.486 10.017-10.017C22.034 6.486 17.548 2 12.017 2z" />
                              </svg>
                            </a>
                            <button
                              type="button"
                              onClick={() => void handleShareCard(product)}
                              title={
                                copiedProductId === product.id
                                  ? 'Link copied!'
                                  : `Copy link or share ${product.name}`
                              }
                              aria-label={`Copy link or share ${product.name}`}
                              className={`w-7 h-7 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                                copiedProductId === product.id
                                  ? 'text-[#00FF9D] bg-[#00FF9D]/15'
                                  : 'text-[#E9D5FF]/75 hover:text-[#00D4FF] hover:bg-white/10'
                              }`}
                            >
                              {copiedProductId === product.id ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Share2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <a
                              href={productHref}
                              onClick={(e) => {
                                e.preventDefault();
                                openDetail(product);
                              }}
                              aria-label={`View full details for ${product.name}`}
                              className="inline-flex items-center gap-1 py-1 px-1 text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] transition-colors cursor-pointer shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Details</span>
                            </a>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => onAddToCart(product, 1)}
                            className={
                              outOfStock
                                ? 'w-full min-h-[40px] py-2 px-3 rounded-full bg-white/10 border border-white/15 text-white/50 font-display font-bold uppercase text-xs cursor-not-allowed'
                                : inCartQty > 0
                                  ? 'btn-neon-green w-full !min-h-[40px] !py-1.5 !px-3 text-[11px] sm:text-xs'
                                  : 'btn-neon-primary w-full !min-h-[40px] !py-1.5 !px-3 text-[11px] sm:text-xs'
                            }
                          >
                            {!outOfStock &&
                              (inCartQty > 0 ? (
                                <Check className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                              ))}
                            <span className="truncate">
                              {outOfStock
                                ? 'Sold Out'
                                : inCartQty > 0
                                  ? `In Cart (${inCartQty}) · Add +`
                                  : 'Add to Cart'}
                            </span>
                          </button>

                          {!outOfStock && (
                            <button
                              type="button"
                              onClick={() => onBuyNowWithPayPal(product, 1)}
                              className="w-full min-h-[38px] py-1.5 px-3 rounded-full bg-[#FFC439] hover:bg-[#FFD166] active:scale-[0.98] text-[#003087] font-display font-black text-[11px] sm:text-xs tracking-tight shadow-[0_0_14px_rgba(255,196,57,0.3)] flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                            >
                              <span>Pay with</span>
                              <span className="font-black tracking-tighter">
                                Pay<span className="text-[#0070BA]">Pal</span>
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Progressive Pagination Controls */}
            {remainingCount > 0 && (
              <div className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                  className="btn-neon-blue text-xs sm:text-sm px-7 min-h-[46px]"
                >
                  <ChevronDown className="w-4 h-4 shrink-0" />
                  Load {Math.min(LOAD_MORE_STEP, remainingCount)} More Pieces
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredProducts.length)}
                  className="btn-neon-outline text-xs sm:text-sm px-6 min-h-[46px] border-[#00FF9D]/60 text-[#7CF2C0]"
                >
                  Show All {filteredProducts.length} Pieces
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
