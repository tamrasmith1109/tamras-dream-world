import React, { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  ShoppingBag,
  Sparkles,
  Ruler,
  Palette,
  Layers,
  X,
  Plus,
  Minus,
  Eye,
  Wand2,
  Gift,
  ShieldCheck,
  ChevronDown,
  Search,
  ArrowUpDown,
  Check,
} from 'lucide-react';
import type {
  AnalyticsProductAction,
  CartItem,
  PageView,
  Product,
  ProductCategory,
  PublicAnalyticsSummary,
  StoreSettings,
} from '../types';
import { categoryLabel, formatProductPrice } from '../data/defaults';
import { getProductSlug } from '../utils/productSlug';

interface ShopSectionProps {
  products: Product[];
  settings: StoreSettings;
  cart: CartItem[];
  selectedCategory: 'all' | ProductCategory;
  onSelectCategory: (cat: 'all' | ProductCategory) => void;
  onNavigate: (
    page: PageView,
    options?: {
      category?: 'all' | ProductCategory;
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

type SortOption = 'featured' | 'popular' | 'name_asc' | 'price_asc' | 'price_desc';

const INITIAL_PAGE_SIZE = 15;
const LOAD_MORE_STEP = 15;

const COLOUR_FILTERS: Array<{ id: string; label: string; dot: string }> = [
  { id: 'all', label: 'All Colours', dot: 'linear-gradient(135deg,#FF2E9A,#00D4FF,#00FF9D)' },
  { id: 'pink', label: 'Pink', dot: '#FF6FB5' },
  { id: 'purple', label: 'Purple', dot: '#A855F7' },
  { id: 'blue', label: 'Blue', dot: '#00D4FF' },
  { id: 'green', label: 'Green', dot: '#00FF9D' },
  { id: 'white', label: 'White', dot: '#F8FAFC' },
  { id: 'yellow', label: 'Yellow', dot: '#FFD166' },
  { id: 'red', label: 'Red', dot: '#EF4444' },
  { id: 'brown', label: 'Brown', dot: '#A16207' },
  { id: 'black', label: 'Black', dot: '#1F2937' },
  { id: 'gold', label: 'Gold', dot: '#F59E0B' },
  { id: 'rainbow', label: 'Rainbow', dot: 'linear-gradient(90deg,#EF4444,#F59E0B,#10B981,#3B82F6,#A855F7)' },
];

function parseNumericPrice(raw: string): number | null {
  const num = Number((raw || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : null;
}

function matchesColourFilter(product: Product, colourId: string): boolean {
  if (colourId === 'all') return true;
  const tags = (product.colourTags && product.colourTags.length > 0
    ? product.colourTags
    : product.colours.split(/[,/—]+/)
  ).map((t) => t.trim().toLowerCase());

  return tags.some((tag) => {
    if (colourId === 'rainbow') {
      return tag.includes('rainbow') || tag.includes('multi');
    }
    if (colourId === 'purple') {
      return tag.includes('purple') || tag.includes('lavender') || tag.includes('violet');
    }
    if (colourId === 'green') {
      return tag.includes('green') || tag.includes('mint') || tag.includes('sage') || tag.includes('emerald');
    }
    if (colourId === 'blue') {
      return tag.includes('blue') || tag.includes('aqua') || tag.includes('teal') || tag.includes('turquoise') || tag.includes('cyan');
    }
    if (colourId === 'white') {
      return tag.includes('white') || tag.includes('cream') || tag.includes('ivory');
    }
    if (colourId === 'brown') {
      return tag.includes('brown') || tag.includes('tan') || tag.includes('beige') || tag.includes('rust');
    }
    if (colourId === 'red') {
      return tag.includes('red') || tag.includes('burgundy') || tag.includes('crimson');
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
  // Store activeProductId so any live Admin edit immediately updates an open modal
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [selectedColour, setSelectedColour] = useState<string>('all');
  const [quickQuery, setQuickQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_PAGE_SIZE);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const activeProduct = useMemo(
    () => (activeProductId ? products.find((p) => p.id === activeProductId) || null : null),
    [activeProductId, products],
  );

  const categoryCounts = useMemo(() => {
    let sun = 0;
    let dream = 0;
    let custom = 0;
    for (const p of products) {
      if (p.category === 'sun_catcher') sun++;
      else if (p.category === 'dream_catcher') dream++;
      else if (p.category === 'custom') custom++;
    }
    return { all: products.length, sun_catcher: sun, dream_catcher: dream, custom };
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

  // Reset pagination when filter or search changes
  useEffect(() => {
    setVisibleCount(INITIAL_PAGE_SIZE);
  }, [selectedCategory, selectedColour, quickQuery, sortBy]);

  // Lock background scroll & bind Escape when PDP modal is open
  useEffect(() => {
    if (!activeProductId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveProductId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeProductId]);

  const filteredProducts = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    const base = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!matchesColourFilter(p, selectedColour)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.colours.toLowerCase().includes(q) ||
        (p.colourTags || []).some((t) => t.toLowerCase().includes(q)) ||
        p.materials.toLowerCase().includes(q) ||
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
        const pa = parseNumericPrice(a.price) ?? Number.MAX_SAFE_INTEGER;
        const pb = parseNumericPrice(b.price) ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => {
        const pa = parseNumericPrice(a.price) ?? -1;
        const pb = parseNumericPrice(b.price) ?? -1;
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

  // Support deep-jumping to a trending piece from the Hero Pulse bar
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

  const filterTabs: Array<{ id: 'all' | ProductCategory; label: string; count: number }> = [
    { id: 'all', label: 'All Creations', count: categoryCounts.all },
    { id: 'dream_catcher', label: 'Dream Catchers', count: categoryCounts.dream_catcher },
    { id: 'sun_catcher', label: 'Sun Catchers', count: categoryCounts.sun_catcher },
    { id: 'custom', label: 'Custom', count: categoryCounts.custom },
  ];

  return (
    <section id="shop" className="relative py-12 sm:py-18 px-3.5 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-8">
          <p className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#FF6FB5]">
            <Sparkles className="w-3.5 h-3.5 text-[#00FF9D]" />
            Handmade in Perth, Western Australia
          </p>
          <h2 className="font-display font-black uppercase text-[clamp(2rem,5.5vw,3.5rem)] leading-tight heading-cosmic">
            SHOP THE DREAM GALLERY
          </h2>
          <p className="text-[#E9D5FF] text-sm sm:text-base lg:text-lg max-w-2xl mx-auto">
            Every dream catcher, crystal sun catcher, and macrame hanging below is
            made by hand by Tamra. Ready pieces post from Perth within{' '}
            <span className="text-[#00FF9D] font-semibold">1–3 business days</span>.
          </p>
        </div>

        {/* Category Filter Tabs (Horizontal Scrollable on Mobile, Centered on Desktop) */}
        <div className="flex items-center sm:justify-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar pb-2 mb-4 -mx-1 px-1">
          {filterTabs.map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectCategory(tab.id)}
                className={`shrink-0 whitespace-nowrap min-h-[44px] px-4 sm:px-6 py-2 rounded-full font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-gradient-to-r from-[#FF2E9A] via-[#B32EFF] to-[#00D4FF] border-white/60 text-white shadow-[0_0_20px_rgba(255,46,154,0.45)]'
                    : 'bg-[#0D0522]/90 border-[#00D4FF]/45 text-[#E9D5FF] hover:border-[#FF2E9A] hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {tab.id !== 'custom' && (
                  <span
                    className={`text-[11px] tabular-nums ${
                      active ? 'text-white/90' : 'text-[#7CF2C0]/90'
                    }`}
                  >
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Inline Search + Sort + Colour Rail */}
        {selectedCategory !== 'custom' && (
          <div className="mb-8 space-y-4">
            {/* Search & Sort Controls */}
            <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3">
              <div className="sm:col-span-8 relative">
                <Search className="w-4 h-4 text-[#00D4FF] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Search pieces, moon, star, crystal, pink..."
                  aria-label="Filter creations by keyword"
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
                  aria-label="Sort creations"
                  className="cosmic-input !py-2.5 !pl-10 !pr-4 !rounded-full text-sm appearance-none cursor-pointer"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="popular">Sort: Most Clicked</option>
                  <option value="name_asc">Sort: Name (A–Z)</option>
                  <option value="price_asc">Sort: Price Low–High</option>
                  <option value="price_desc">Sort: Price High–Low</option>
                </select>
              </div>
            </div>

            {/* Colour Filter Rail: Single Swipeable Row on Mobile, Wrapped Centered on Desktop */}
            <div className="flex items-center sm:flex-wrap sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
              {COLOUR_FILTERS.map((cf) => {
                const active = selectedColour === cf.id;
                return (
                  <button
                    key={cf.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedColour(cf.id)}
                    className={`shrink-0 whitespace-nowrap min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-display font-bold uppercase tracking-wider border transition-all cursor-pointer ${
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

            {/* Quiet Unboxed Result Summary + Clear Filters Action */}
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#7CF2C0]/90 font-display font-semibold tracking-wider uppercase tabular-nums">
              <span>
                Showing {visibleProducts.length} of {filteredProducts.length} matching creations
              </span>
              {hasActiveFilters && (
                <>
                  <span aria-hidden="true" className="text-white/30">·</span>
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
        )}

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="cosmic-panel p-8 sm:p-10 text-center max-w-xl mx-auto space-y-5">
            <Wand2 className="w-10 h-10 text-[#00FF9D] mx-auto" />
            <h3 className="font-display font-extrabold uppercase text-2xl heading-cosmic">
              {selectedCategory === 'custom'
                ? 'Want A Custom Creation?'
                : 'No Matching Pieces Found'}
            </h3>
            <p className="text-[#E9D5FF] text-sm sm:text-base">
              {selectedCategory === 'custom'
                ? 'Choose your piece type, colour mix, and hoop size—Tamra weaves custom pieces by hand in Perth in 5–10 business days.'
                : 'Try clearing your colour or keyword filter, or order a custom piece in your own colours!'}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {selectedCategory === 'custom' ? (
                <button
                  type="button"
                  onClick={() => onNavigate('custom')}
                  className="btn-neon-green text-sm"
                >
                  <Wand2 className="w-4 h-4" />
                  Build Your Custom Piece
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory('all');
                      setSelectedColour('all');
                      setQuickQuery('');
                    }}
                    className="btn-neon-blue text-sm"
                  >
                    Show All Creations
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('custom')}
                    className="btn-neon-outline text-sm"
                  >
                    <Wand2 className="w-4 h-4" />
                    Order Custom
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
              {visibleProducts.map((product, index) => {
                const isLiked = wishlistIds.includes(product.id);
                const priceInfo = formatProductPrice(product.price, settings);
                const outOfStock = product.inStock === false;
                const inCartQty = cartQtyByProductId[product.id] || 0;
                const imgBroken = Boolean(brokenImages[product.id]) || !product.imageUrl;

                const productSlug = getProductSlug(product);
                const productHref = `/product/${productSlug}`;

                return (
                  <article
                    key={product.id}
                    className="cosmic-card flex flex-col overflow-hidden group rounded-2xl"
                  >
                    {/* Clean Portrait Image Frame (Real Product Page Link + Fallback) */}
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
                        {/* Clean Unboxed Category Kicker */}
                        <p className="text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF]/90 truncate">
                          {categoryLabel(product.category)}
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
                            <span className="truncate">{product.size}</span>
                          </div>
                        </div>
                      </div>

                      {/* Price Baseline + Touch-Friendly CTA */}
                      <div className="pt-2.5 border-t border-white/10 space-y-2">
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={
                              priceInfo.isComingSoon
                                ? 'font-display font-extrabold text-[11px] sm:text-xs uppercase tracking-wide text-[#00FF9D] truncate'
                                : 'font-display font-black text-sm sm:text-base text-[#FFD166] tabular-nums'
                            }
                          >
                            {priceInfo.label}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            {(analyticsSummary?.productClicks?.[product.id] || 0) > 0 && (
                              <span
                                title="Total shopper clicks on this piece"
                                className="text-[11px] font-mono text-[#E9D5FF]/70 tabular-nums"
                              >
                                {analyticsSummary?.productClicks?.[product.id]} clicks
                              </span>
                            )}
                            <a
                              href={productHref}
                              onClick={(e) => {
                                e.preventDefault();
                                openDetail(product);
                              }}
                              aria-label={`View full details for ${product.name}`}
                              className="inline-flex items-center gap-1 py-1 px-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] transition-colors cursor-pointer shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Details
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
                                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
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
                  onClick={() =>
                    setVisibleCount((prev) => prev + LOAD_MORE_STEP)
                  }
                  className="btn-neon-blue text-xs sm:text-sm px-7"
                >
                  <ChevronDown className="w-4 h-4 shrink-0" />
                  Load {Math.min(LOAD_MORE_STEP, remainingCount)} More Creations
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredProducts.length)}
                  className="btn-neon-outline text-xs sm:text-sm px-6 border-[#00FF9D]/60 text-[#7CF2C0]"
                >
                  Show All {filteredProducts.length} Pieces
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Product Detail Modal — Sticky Mobile Purchase Bar + Scrollable Specs */}
      {activeProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-[#04010C]/88 backdrop-blur-md"
          onClick={() => setActiveProductId(null)}
        >
          <div
            className="cosmic-panel w-full sm:max-w-4xl max-h-[93vh] rounded-b-none sm:rounded-[26px] overflow-hidden flex flex-col md:flex-row border-[#00D4FF]/60 shadow-[0_0_60px_rgba(255,46,154,0.32),0_0_55px_rgba(0,212,255,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Image Frame */}
            <div className="md:w-1/2 relative bg-[#080316] h-[34vh] sm:h-[42vh] md:h-auto md:min-h-[460px] shrink-0 flex items-center justify-center overflow-hidden">
              {brokenImages[activeProduct.id] || !activeProduct.imageUrl ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#FF2E9A]/25 via-[#180A38] to-[#00D4FF]/20">
                  <Sparkles className="w-10 h-10 text-[#FFD166] mb-3" />
                  <span className="font-display font-bold text-base text-white">
                    {activeProduct.name}
                  </span>
                </div>
              ) : (
                <img
                  src={activeProduct.imageUrl}
                  alt={activeProduct.imageAltText || activeProduct.name}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => markImageBroken(activeProduct.id)}
                  className="w-full h-full object-contain"
                />
              )}

              {/* Close button accessible at top-right on mobile too */}
              <button
                type="button"
                onClick={() => setActiveProductId(null)}
                aria-label="Close product details"
                className="md:hidden absolute top-3 right-3 icon-btn-neon !w-10 !h-10 bg-[#070312]/90"
              >
                <X className="w-5 h-5 text-[#FF6FB5]" />
              </button>

              {activeProduct.inStock === false && (
                <span className="absolute bottom-3 left-3 px-3.5 py-1.5 rounded-full bg-[#FF2E9A] text-white text-xs font-display font-black uppercase tracking-wider shadow-[0_0_16px_rgba(255,46,154,0.8)]">
                  Currently Sold Out
                </span>
              )}
            </div>

            {/* Right Contiguous Purchase Module (Scrollable Specs + Pinned Buy Footer) */}
            <div className="md:w-1/2 flex flex-col min-h-0 flex-1 relative">
              <button
                type="button"
                onClick={() => setActiveProductId(null)}
                aria-label="Close product details"
                className="hidden md:inline-flex absolute top-4 right-4 z-10 icon-btn-neon !w-10 !h-10"
              >
                <X className="w-5 h-5 text-[#FF6FB5]" />
              </button>

              {/* Scrollable Details Body */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-4">
                <div className="space-y-2 md:pr-10">
                  <p className="text-xs font-display font-bold uppercase tracking-[0.18em] text-[#00FF9D]">
                    {categoryLabel(activeProduct.category)}
                  </p>
                  <h3
                    id="pdp-title"
                    className="font-display font-black uppercase text-xl sm:text-2xl lg:text-3xl heading-cosmic leading-tight"
                  >
                    {activeProduct.name}
                  </h3>

                  {(() => {
                    const pInfo = formatProductPrice(activeProduct.price, settings);
                    const totalPieceClicks =
                      analyticsSummary?.productClicks?.[activeProduct.id] || 0;
                    return (
                      <div className="pt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                        <span
                          className={
                            pInfo.isComingSoon
                              ? 'inline-block px-3.5 py-1 rounded-full bg-[#00FF9D]/15 border border-[#00FF9D]/60 text-[#00FF9D] font-display font-extrabold text-xs sm:text-sm uppercase tracking-wider'
                              : 'font-display font-black text-2xl sm:text-3xl text-[#FFD166] tabular-nums'
                          }
                        >
                          {pInfo.label}
                        </span>
                        {totalPieceClicks > 0 && (
                          <span className="text-xs font-mono text-[#7CF2C0]/85 tabular-nums">
                            {totalPieceClicks.toLocaleString()} shopper{' '}
                            {totalPieceClicks === 1 ? 'click' : 'clicks'}
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <p className="text-[#E9D5FF] text-sm sm:text-base leading-relaxed">
                  {activeProduct.details}
                </p>

                {/* Full Specs Box */}
                <div className="rounded-2xl bg-white/5 border border-[#7B2FFF]/40 p-4 space-y-2.5 text-sm">
                  <div className="flex items-start gap-2.5">
                    <Palette className="w-4 h-4 text-[#FF2E9A] shrink-0 mt-1" />
                    <div>
                      <span className="text-[#FF6FB5] font-bold uppercase text-[11px] tracking-wider block">
                        Colours
                      </span>
                      <span className="text-white">{activeProduct.colours}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Ruler className="w-4 h-4 text-[#00D4FF] shrink-0 mt-1" />
                    <div>
                      <span className="text-[#00D4FF] font-bold uppercase text-[11px] tracking-wider block">
                        Size
                      </span>
                      <span className="text-white">{activeProduct.size}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Layers className="w-4 h-4 text-[#00FF9D] shrink-0 mt-1" />
                    <div>
                      <span className="text-[#00FF9D] font-bold uppercase text-[11px] tracking-wider block">
                        Materials
                      </span>
                      <span className="text-white">{activeProduct.materials}</span>
                    </div>
                  </div>
                  {activeProduct.whatsIncluded?.trim() && (
                    <div className="flex items-start gap-2.5">
                      <Gift className="w-4 h-4 text-[#FFD166] shrink-0 mt-1" />
                      <div>
                        <span className="text-[#FFD166] font-bold uppercase text-[11px] tracking-wider block">
                          What&apos;s Included
                        </span>
                        <span className="text-white whitespace-pre-line">
                          {activeProduct.whatsIncluded}
                        </span>
                      </div>
                    </div>
                  )}
                  {activeProduct.care?.trim() && (
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-[#7CF2C0] shrink-0 mt-1" />
                      <div>
                        <span className="text-[#7CF2C0] font-bold uppercase text-[11px] tracking-wider block">
                          Care
                        </span>
                        <span className="text-white whitespace-pre-line">
                          {activeProduct.care}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Custom colour prompt */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveProductId(null);
                    onNavigate('custom');
                  }}
                  className="text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Love this style in different colours? Request Custom →
                </button>
              </div>

              {/* Sticky Bottom Purchase Bar (Always Reachable on Mobile & Desktop) */}
              <div className="p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#080318]/96 space-y-3 shrink-0">
                {activeProduct.inStock !== false && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF]">
                      Quantity
                    </span>
                    <div className="flex items-center gap-2 rounded-full bg-white/5 border border-[#00D4FF]/45 p-1">
                      <button
                        type="button"
                        onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-white cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-display font-black text-white tabular-nums">
                        {modalQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setModalQty((q) => Math.min(20, q + 1))}
                        aria-label="Increase quantity"
                        className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-white cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    {activeProduct.inStock === false ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProductId(null);
                          onNavigate('custom');
                        }}
                        className="btn-neon-green flex-1 text-xs sm:text-sm"
                      >
                        <Wand2 className="w-4 h-4 shrink-0" />
                        Request Custom Piece
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onAddToCart(activeProduct, modalQty);
                          setActiveProductId(null);
                        }}
                        className="btn-neon-primary flex-1 text-xs sm:text-sm"
                      >
                        <ShoppingBag className="w-4 h-4 shrink-0" />
                        Add to Cart
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleWishlist(activeProduct.id)}
                      aria-label={
                        wishlistIds.includes(activeProduct.id)
                          ? 'Remove from favourites'
                          : 'Save to favourites'
                      }
                      className="btn-neon-outline text-xs sm:text-sm px-4 sm:px-5 shrink-0"
                    >
                      <Heart
                        className={`w-4 h-4 shrink-0 ${
                          wishlistIds.includes(activeProduct.id) ? 'fill-current' : ''
                        }`}
                      />
                      <span className="hidden sm:inline">
                        {wishlistIds.includes(activeProduct.id) ? 'Saved' : 'Save'}
                      </span>
                    </button>
                  </div>

                  {activeProduct.inStock !== false && (
                    <button
                      type="button"
                      onClick={() => {
                        const chosen = activeProduct;
                        const qty = modalQty;
                        setActiveProductId(null);
                        onBuyNowWithPayPal(chosen, qty);
                      }}
                      className="w-full min-h-[46px] py-2.5 px-5 rounded-full bg-[#FFC439] hover:bg-[#FFD166] active:scale-[0.99] text-[#003087] font-display font-black text-sm tracking-tight shadow-[0_0_22px_rgba(255,196,57,0.4)] flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <span>Buy Now with</span>
                      <span className="text-base font-black tracking-tighter">
                        Pay<span className="text-[#0070BA]">Pal</span>
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
