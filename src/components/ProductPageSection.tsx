import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Film,
  Gift,
  Heart,
  Layers,
  MapPin,
  Palette,
  Play,
  Ruler,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Sun,
  Truck,
  Wand2,
} from 'lucide-react';
import {
  categoryLabel,
  formatProductPrice,
  PERTH_TRUST_BANNER,
} from '../data/defaults';
import {
  DEFAULT_PERTH_DISPATCH_TEXT,
  getProductSlug,
  sanitizeMediaUrl,
} from '../utils/productSlug';
import type {
  AnalyticsProductAction,
  CartItem,
  PageView,
  PolicyModalType,
  Product,
  PublicAnalyticsSummary,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

interface ProductPageSectionProps {
  product: Product;
  allProducts: Product[];
  settings: StoreSettings;
  cart: CartItem[];
  wishlistIds: string[];
  analyticsSummary?: PublicAnalyticsSummary;
  onNavigate: (
    page: PageView,
    opts?: {
      category?: ShopCategoryFilter;
      scrollToShop?: boolean;
      productSlug?: string;
    },
  ) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, qty?: number) => void;
  onBuyNowWithPayPal: (product: Product, qty?: number) => void;
  onOpenPolicy?: (policy: PolicyModalType) => void;
  onTrackProductClick?: (product: Product, action: AnalyticsProductAction) => void;
}

type MediaSlot =
  | { id: string; kind: 'image'; label: string; src: string }
  | { id: string; kind: 'video'; label: string; src: string };

export const ProductPageSection: React.FC<ProductPageSectionProps> = ({
  product,
  allProducts,
  settings,
  cart,
  wishlistIds,
  analyticsSummary,
  onNavigate,
  onToggleWishlist,
  onAddToCart,
  onBuyNowWithPayPal,
  onOpenPolicy,
  onTrackProductClick,
}) => {
  const [selectedMediaId, setSelectedMediaId] = useState<string>('photo-0');
  const [imgBroken, setImgBroken] = useState(false);

  const mediaSlots = useMemo<MediaSlot[]>(() => {
    const slots: MediaSlot[] = [];
    const mainPhoto = sanitizeMediaUrl(product.imageUrl, 'image');
    if (mainPhoto) {
      slots.push({
        id: 'photo-0',
        kind: 'image',
        label: 'Window Light Photo',
        src: mainPhoto,
      });
    }
    const extras = Array.isArray(product.windowLightPhotos)
      ? product.windowLightPhotos
      : [];
    extras.forEach((rawUrl, idx) => {
      const safe = sanitizeMediaUrl(rawUrl, 'image');
      if (safe && safe !== mainPhoto) {
        slots.push({
          id: `photo-${idx + 1}`,
          kind: 'image',
          label: `Window Angle ${idx + 2}`,
          src: safe,
        });
      }
    });
    const safeVideo = sanitizeMediaUrl(product.sunlightVideoUrl, 'video');
    slots.push({
      id: 'sunlight-clip',
      kind: 'video',
      label: safeVideo ? 'Sunlight Video Clip' : 'Sunlight Clip Slot',
      src: safeVideo,
    });
    return slots;
  }, [product.imageUrl, product.windowLightPhotos, product.sunlightVideoUrl]);

  useEffect(() => {
    setSelectedMediaId('photo-0');
    setImgBroken(false);
  }, [product.id]);

  const activeSlot =
    mediaSlots.find((s) => s.id === selectedMediaId) || mediaSlots[0] || null;

  const priceInfo = formatProductPrice(product.price, settings);
  const stockCount =
    typeof product.stockCount === 'number'
      ? product.stockCount
      : product.inStock === false
        ? 0
        : 1;
  const outOfStock = product.inStock === false || stockCount <= 0;
  const isSaved = wishlistIds.includes(product.id);
  const inCartQty = cart
    .filter((item) => !item.isCustom && item.productId === product.id)
    .reduce((sum, item) => sum + item.quantity, 0);
  const totalPieceClicks = analyticsSummary?.productClicks?.[product.id] || 0;
  const dispatchCopy =
    product.dispatchTime?.trim() || DEFAULT_PERTH_DISPATCH_TEXT;

  const relatedProducts = useMemo(() => {
    return allProducts
      .filter((p) => p.id !== product.id && p.category === product.category)
      .slice(0, 4);
  }, [allProducts, product.id, product.category]);

  return (
    <section
      aria-labelledby="product-page-title"
      className="relative py-6 sm:py-10 px-3.5 sm:px-6 lg:px-8"
    >
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Breadcrumb & Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              onNavigate('home', { category: 'all', scrollToShop: true })
            }
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-[#00D4FF]/45 hover:border-[#FF2E9A] text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#00D4FF]" />
            Back to Gallery
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-[#E9D5FF]/75 font-display uppercase tracking-wider"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home', { category: 'all' });
              }}
              className="hover:text-[#00D4FF]"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() =>
                onNavigate('home', {
                  category: product.category,
                  scrollToShop: true,
                })
              }
              className="hover:text-[#00D4FF] cursor-pointer"
            >
              {categoryLabel(product.category)}
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#FFD166] font-bold truncate max-w-[200px] sm:max-w-xs">
              {product.name}
            </span>
          </nav>
        </div>

        {/* Main Mobile-First Product Showcase */}
        <article className="cosmic-panel rounded-[28px] overflow-hidden border-[#00D4FF]/45 shadow-[0_0_50px_rgba(0,212,255,0.16)]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Media Column: Window-Light Photos + Looping Sunlight Video Clip Slot */}
            <div className="lg:col-span-6 bg-[#070312] border-b lg:border-b-0 lg:border-r border-white/10 p-3.5 sm:p-5 space-y-3">
              <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-[#0D0522] border border-white/12 flex items-center justify-center">
                {activeSlot?.kind === 'video' ? (
                  activeSlot.src ? (
                    <video
                      key={activeSlot.src}
                      src={activeSlot.src}
                      poster={sanitizeMediaUrl(product.imageUrl, 'image')}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0D0522] via-[#1B093E] to-[#070312] space-y-4">
                      {sanitizeMediaUrl(product.imageUrl, 'image') && !imgBroken && (
                        <img
                          src={product.imageUrl}
                          alt={product.imageAltText || product.name}
                          className="w-40 h-52 object-cover rounded-xl border border-[#FFD166]/45 shadow-[0_0_24px_rgba(255,209,102,0.2)]"
                        />
                      )}
                      <div className="space-y-1.5 max-w-xs">
                        <div className="inline-flex items-center gap-1.5 text-xs font-display font-extrabold uppercase tracking-wider text-[#FFD166]">
                          <Sun className="w-4 h-4" />
                          Looping Sunlight Video Slot
                        </div>
                        <p className="text-xs text-[#E9D5FF]/85 leading-relaxed">
                          Shot in Perth window light. Hang in direct morning or
                          afternoon sun to see prism sparkles move across your wall.
                        </p>
                      </div>
                    </div>
                  )
                ) : activeSlot?.src && !imgBroken ? (
                  <img
                    src={activeSlot.src}
                    alt={product.imageAltText || product.name}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setImgBroken(true)}
                    className={`w-full h-full object-cover ${
                      outOfStock ? 'opacity-70 grayscale-[25%]' : ''
                    }`}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#FF2E9A]/20 via-[#180A38] to-[#00D4FF]/20">
                    <Sparkles className="w-10 h-10 text-[#FFD166] mb-3" />
                    <span className="font-display font-bold text-base text-white">
                      {product.name}
                    </span>
                  </div>
                )}

                <span
                  className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-display font-black uppercase tracking-wider border backdrop-blur-md ${
                    outOfStock
                      ? 'bg-[#FF2E9A] border-white/40 text-white'
                      : 'bg-[#070312]/85 border-[#00FF9D]/60 text-[#00FF9D]'
                  }`}
                >
                  {outOfStock ? 'Sold Out' : `Handmade — ${stockCount} Available`}
                </span>
              </div>

              {/* Media Switcher Strip */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {mediaSlots.map((slot) => {
                  const isActive = activeSlot?.id === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setImgBroken(false);
                        setSelectedMediaId(slot.id);
                      }}
                      className={`shrink-0 min-h-[46px] px-3 py-1.5 rounded-xl border text-xs font-display font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-white'
                          : 'bg-white/5 border-white/15 text-[#E9D5FF]/85 hover:border-[#FF6FB5]/60'
                      }`}
                    >
                      {slot.kind === 'video' ? (
                        <Film className="w-4 h-4 text-[#FFD166] shrink-0" />
                      ) : (
                        <Sun className="w-4 h-4 text-[#00FF9D] shrink-0" />
                      )}
                      <span>{slot.label}</span>
                      {slot.kind === 'video' && slot.src && (
                        <Play className="w-3 h-3 fill-current text-[#FFD166]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Info Column */}
            <div className="lg:col-span-6 p-5 sm:p-7 lg:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-display font-extrabold uppercase tracking-[0.18em] text-[#00FF9D]">
                    {categoryLabel(product.category)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#7CF2C0] font-semibold">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    Handmade by Tamra in Perth, WA
                  </span>
                </div>

                <h1
                  id="product-page-title"
                  className="font-display font-black uppercase text-2xl sm:text-3xl lg:text-[2.1rem] heading-cosmic leading-tight"
                >
                  {product.name}
                </h1>

                {/* Price + Stock Status */}
                <div className="flex flex-wrap items-baseline justify-between gap-3 pt-1">
                  <div className="flex items-baseline gap-3">
                    <span className="font-display font-black text-3xl sm:text-4xl text-[#FFD166] tabular-nums">
                      {priceInfo.label}
                    </span>
                    <span className="text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF]/70">
                      AUD
                    </span>
                  </div>
                  {totalPieceClicks > 0 && (
                    <span className="text-xs font-mono text-[#E9D5FF]/75 tabular-nums">
                      {totalPieceClicks.toLocaleString()} views
                    </span>
                  )}
                </div>

                {/* Perth Shipping & Trust Block */}
                <div className="rounded-2xl bg-[#00FF9D]/10 border border-[#00FF9D]/40 px-4 py-3 flex items-start gap-2.5">
                  <Truck className="w-4 h-4 text-[#00FF9D] shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm font-semibold text-[#E9D5FF] leading-snug">
                    {PERTH_TRUST_BANNER}
                  </p>
                </div>

                {/* Top Quick-Scan Specs */}
                <div className="rounded-2xl bg-white/5 border border-[#00D4FF]/35 p-4 space-y-3 text-sm">
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-[#00FF9D] shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#00FF9D] block">
                        Dispatch From Perth, WA
                      </span>
                      <span className="text-white">{dispatchCopy}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 pt-2 border-t border-white/10">
                    <Ruler className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF] block">
                        Exact Dimensions
                      </span>
                      <span className="text-white">{product.dimensions || product.size}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 pt-2 border-t border-white/10">
                    <Layers className="w-4 h-4 text-[#FF6FB5] shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#FF6FB5] block">
                        Materials
                      </span>
                      <span className="text-white">{product.materials}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 pt-2 border-t border-white/10">
                    <Palette className="w-4 h-4 text-[#FFD166] shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#FFD166] block">
                        Colours
                      </span>
                      <span className="text-white">{product.colours}</span>
                    </div>
                  </div>
                </div>

                {/* Clear Primary Buy CTA + Secondary Actions */}
                <div className="space-y-2.5 pt-1">
                  {outOfStock ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('custom')}
                      className="btn-neon-green w-full text-sm sm:text-base min-h-[54px]"
                    >
                      <Wand2 className="w-5 h-5 shrink-0" />
                      Order Custom Version (From AU$45)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onBuyNowWithPayPal(product, 1)}
                      className="w-full min-h-[54px] py-3 px-6 rounded-full bg-[#FFC439] hover:bg-[#FFD166] active:scale-[0.99] text-[#003087] font-display font-black text-base tracking-tight shadow-[0_0_26px_rgba(255,196,57,0.45)] flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <span>Buy Now with</span>
                      <span className="text-lg font-black tracking-tighter">
                        Pay<span className="text-[#0070BA]">Pal</span>
                      </span>
                      {!priceInfo.isComingSoon && (
                        <span className="font-mono text-sm ml-1 tabular-nums">
                          · {priceInfo.label}
                        </span>
                      )}
                    </button>
                  )}

                  <div className="flex items-center justify-between gap-3 px-1 pt-0.5 text-xs">
                    {!outOfStock ? (
                      <button
                        type="button"
                        onClick={() => onAddToCart(product, 1)}
                        className="inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-white py-2 cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                        {inCartQty > 0
                          ? `In Cart (${inCartQty}) · Add Another`
                          : 'Add to Cart'}
                      </button>
                    ) : (
                      <span className="text-[#E9D5FF]/70">
                        Sold out — custom orders take 5–10 business days
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      aria-label={
                        isSaved ? 'Remove from favourites' : 'Save to favourites'
                      }
                      className={`inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-wider py-2 cursor-pointer ${
                        isSaved
                          ? 'text-[#FF6FB5]'
                          : 'text-[#E9D5FF]/80 hover:text-[#FF6FB5]'
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`}
                      />
                      {isSaved ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Lower Details: Description, Included, Care & Decorative Safety Notice */}
              <div className="space-y-4 pt-4 border-t border-white/10 text-sm">
                <p className="text-[#E9D5FF] leading-relaxed">{product.details}</p>

                {(product.whatsIncluded?.trim() || product.care?.trim()) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {product.whatsIncluded?.trim() && (
                      <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
                        <span className="font-display font-bold uppercase tracking-wider text-[#FFD166] inline-flex items-center gap-1.5">
                          <Gift className="w-3.5 h-3.5" />
                          What&apos;s Included
                        </span>
                        <p className="text-[#E9D5FF]/90 leading-relaxed whitespace-pre-line">
                          {product.whatsIncluded}
                        </p>
                      </div>
                    )}

                    {product.care?.trim() && (
                      <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
                        <span className="font-display font-bold uppercase tracking-wider text-[#7CF2C0] inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Care Guide
                        </span>
                        <p className="text-[#E9D5FF]/90 leading-relaxed whitespace-pre-line">
                          {product.care}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Australian Safety & Nursery Compliance Callout */}
                <div className="rounded-xl bg-[#FFD166]/10 border border-[#FFD166]/35 p-3 flex items-start gap-2.5 text-xs text-[#E9D5FF]/90">
                  <ShieldAlert className="w-4 h-4 text-[#FFD166] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong className="text-[#FFD166]">Safety Notice:</strong> Decorative wall
                    or window hanging only — not a toy. Contains small beads and cords; hang
                    securely out of reach of babies and young children.{' '}
                    {onOpenPolicy && (
                      <button
                        type="button"
                        onClick={() => onOpenPolicy('safety')}
                        className="text-[#00D4FF] underline underline-offset-2 hover:text-white cursor-pointer"
                      >
                        Full Safety &amp; Care Notice
                      </button>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('custom')}
                  className="text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Want this piece made in your own colours? Custom Order →
                </button>
              </div>
            </div>
          </div>
        </article>

        {/* Related Handmade Pieces */}
        {relatedProducts.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-black uppercase text-xl sm:text-2xl heading-cosmic">
                More Handmade Pieces
              </h2>
              <button
                type="button"
                onClick={() =>
                  onNavigate('home', {
                    category: product.category,
                    scrollToShop: true,
                  })
                }
                className="text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] cursor-pointer"
              >
                View All →
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {relatedProducts.map((rel) => {
                const relSlug = getProductSlug(rel);
                const relPrice = formatProductPrice(rel.price, settings);
                return (
                  <a
                    key={rel.id}
                    href={`/product/${relSlug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onTrackProductClick?.(rel, 'view');
                      onNavigate('product', { productSlug: relSlug });
                    }}
                    className="cosmic-card rounded-2xl overflow-hidden flex flex-col group"
                  >
                    <div className="aspect-[3/4] bg-[#0A041A] overflow-hidden border-b border-white/10">
                      <img
                        src={rel.imageUrl}
                        alt={rel.imageAltText || rel.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 space-y-1">
                      <p className="font-display font-bold text-xs sm:text-sm text-white group-hover:text-[#00D4FF] line-clamp-2">
                        {rel.name}
                      </p>
                      <p className="font-display font-black text-sm text-[#FFD166] tabular-nums">
                        {relPrice.label}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
