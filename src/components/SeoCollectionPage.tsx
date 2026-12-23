import React, { useMemo } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  Heart,
  MapPin,
  Palette,
  Ruler,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
  Truck,
  Wand2,
} from 'lucide-react';
import {
  categoryLabel,
  formatProductPrice,
  PERTH_TRUST_BANNER,
} from '../data/defaults';
import {
  getProductsForCollection,
  SEO_COLLECTIONS,
  type SeoCollectionConfig,
} from '../data/seoCollections';
import { getProductSlug } from '../utils/productSlug';
import type {
  AnalyticsProductAction,
  CartItem,
  PageView,
  PolicyModalType,
  Product,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

interface SeoCollectionPageProps {
  collection: SeoCollectionConfig;
  products: Product[];
  settings: StoreSettings;
  cart: CartItem[];
  wishlistIds: string[];
  onNavigate: (
    page: PageView,
    opts?: {
      category?: ShopCategoryFilter;
      scrollToShop?: boolean;
      productSlug?: string;
      collectionSlug?: string;
    },
  ) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, qty?: number) => void;
  onOpenCart?: () => void;
  onBuyNowWithPayPal?: (product: Product, qty?: number) => void;
  onOpenPolicy?: (policy: PolicyModalType) => void;
  onTrackProductClick?: (product: Product, action: AnalyticsProductAction) => void;
}

export const SeoCollectionPage: React.FC<SeoCollectionPageProps> = ({
  collection,
  products,
  settings,
  cart,
  wishlistIds,
  onNavigate,
  onToggleWishlist,
  onAddToCart,
  onOpenCart,
  onOpenPolicy,
  onTrackProductClick,
}) => {
  const matchingProducts = useMemo(
    () => getProductsForCollection(products, collection),
    [products, collection],
  );

  const cartQtyByProductId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      if (!item.isCustom && item.productId) {
        map[item.productId] = (map[item.productId] || 0) + item.quantity;
      }
    }
    return map;
  }, [cart]);

  const otherCollections = useMemo(
    () => SEO_COLLECTIONS.filter((c) => c.slug !== collection.slug),
    [collection.slug],
  );

  return (
    <section
      aria-labelledby="seo-collection-heading"
      className="relative py-8 sm:py-12 px-3.5 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Back Link & Breadcrumb */}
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
            <span className="text-[#FFD166] font-bold">{collection.navLabel}</span>
          </nav>
        </div>

        {/* Hero Header Panel */}
        <header className="cosmic-panel rounded-[28px] p-6 sm:p-8 lg:p-10 space-y-4 border-[#00D4FF]/45">
          <p className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#00FF9D]">
            <Sparkles className="w-3.5 h-3.5 text-[#FFD166]" />
            {collection.eyebrow}
          </p>
          <h1
            id="seo-collection-heading"
            className="font-display font-black uppercase text-2xl sm:text-4xl lg:text-[2.6rem] heading-cosmic leading-tight"
          >
            {collection.h1}
          </h1>
          <p className="text-sm sm:text-base text-[#E9D5FF] max-w-3xl leading-relaxed">
            {collection.intro}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs sm:text-sm text-[#7CF2C0]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <MapPin className="w-4 h-4 text-[#00FF9D] shrink-0" />
              {collection.localNote}
            </span>
          </div>

          <div className="rounded-2xl bg-[#00FF9D]/10 border border-[#00FF9D]/35 px-4 py-2.5 inline-flex items-center gap-2 text-xs font-semibold text-[#E9D5FF]">
            <Truck className="w-4 h-4 text-[#00FF9D] shrink-0" />
            <span>{PERTH_TRUST_BANNER}</span>
          </div>

          {collection.showNurserySafetyNotice && (
            <div className="rounded-2xl bg-[#FFD166]/10 border border-[#FFD166]/35 p-3.5 flex items-start gap-2.5 text-xs text-[#E9D5FF]/90 max-w-3xl">
              <ShieldAlert className="w-4 h-4 text-[#FFD166] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="text-[#FFD166]">Nursery Safety Notice:</strong> All dream
                catchers and crystal sun catchers are decorative wall or window hangings only —
                not toys. Contains small beads and cords; hang securely well out of reach of cots,
                babies, and young children.{' '}
                {onOpenPolicy && (
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('safety')}
                    className="text-[#00D4FF] underline underline-offset-2 hover:text-white cursor-pointer"
                  >
                    Read Full Safety &amp; Care Notice
                  </button>
                )}
              </p>
            </div>
          )}
        </header>

        {/* Count Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-display font-bold uppercase tracking-wider text-[#7CF2C0]/90">
          <span>
            Showing {matchingProducts.length} Handmade {matchingProducts.length === 1 ? 'Piece' : 'Pieces'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('custom')}
            className="inline-flex items-center gap-1.5 text-[#00D4FF] hover:text-[#FF6FB5] cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Need Custom Colours? Order Custom (From AU$45) →
          </button>
        </div>

        {/* Matching Product Grid (Matches Exact Storefront 2-to-5 Column Grid) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
          {matchingProducts.map((product, index) => {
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
            const productSlug = getProductSlug(product);
            const productHref = `/product/${productSlug}`;

            const openDetail = () => {
              onTrackProductClick?.(product, 'view');
              onNavigate('product', { productSlug });
            };

            return (
              <article
                key={product.id}
                className="cosmic-card flex flex-col overflow-hidden group rounded-2xl"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0A041A] border-b border-[#7B2FFF]/35">
                  <a
                    href={productHref}
                    onClick={(e) => {
                      e.preventDefault();
                      openDetail();
                    }}
                    className="block w-full h-full cursor-pointer text-left"
                    aria-label={`View details for ${product.name}`}
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.imageAltText || product.name}
                      loading={index < 4 ? 'eager' : 'lazy'}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                        outOfStock ? 'opacity-65 grayscale-[30%]' : ''
                      }`}
                    />
                  </a>

                  {outOfStock && (
                    <span className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full text-[10px] font-display font-black uppercase tracking-wider bg-[#070312]/92 text-[#FF6FB5] border border-[#FF2E9A]">
                      Sold Out
                    </span>
                  )}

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

                <div className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between gap-2.5">
                  <div className="space-y-1.5">
                    <p className="text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF]/90 truncate">
                      {categoryLabel(product.category)}
                      {!outOfStock && (
                        <span className="text-[#7CF2C0]/85"> · {stockCount} Avail</span>
                      )}
                    </p>

                    <a
                      href={productHref}
                      onClick={(e) => {
                        e.preventDefault();
                        openDetail();
                      }}
                      className="text-left block w-full cursor-pointer"
                    >
                      <h2 className="font-display font-extrabold text-[13px] sm:text-sm text-white group-hover:text-[#00D4FF] transition-colors leading-snug">
                        {product.name}
                      </h2>
                    </a>

                    <div className="space-y-1 text-[11px] text-[#E9D5FF]/85">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Ruler className="w-3 h-3 text-[#00D4FF] shrink-0" />
                        <span className="truncate font-medium text-[#E9D5FF]">
                          {product.dimensions || product.size}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Palette className="w-3 h-3 text-[#FF6FB5] shrink-0" />
                        <span className="truncate">{product.colours}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-display font-black text-sm sm:text-base text-[#FFD166] tabular-nums">
                        {priceInfo.label}
                      </span>
                      <a
                        href={productHref}
                        onClick={(e) => {
                          e.preventDefault();
                          openDetail();
                        }}
                        aria-label={`View full details for ${product.name}`}
                        className="inline-flex items-center gap-1 py-1 px-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] transition-colors cursor-pointer shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </a>
                    </div>

                    {(() => {
                      const atMaxStock = !outOfStock && inCartQty >= stockCount;
                      return (
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => {
                            if (atMaxStock && onOpenCart) {
                              onOpenCart();
                            } else {
                              onAddToCart(product, 1);
                            }
                          }}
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
                              : atMaxStock
                                ? 'In Cart · View Cart'
                                : inCartQty > 0
                                  ? `In Cart (${inCartQty}) · Add +`
                                  : 'Add to Cart'}
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Cross-Link to Other Gift & Decor Collections */}
        <aside className="pt-6 border-t border-white/10 space-y-3">
          <h2 className="font-display font-extrabold uppercase text-sm sm:text-base tracking-wider text-[#00D4FF]">
            Explore More Perth Handmade Collections
          </h2>
          <div className="flex flex-wrap gap-2">
            {otherCollections.map((c) => (
              <a
                key={c.slug}
                href={`/${c.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('collection', { collectionSlug: c.slug });
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-[#00D4FF]/15 border border-white/15 hover:border-[#00D4FF]/60 text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white inline-flex items-center transition-colors"
              >
                {c.navLabel}
              </a>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
};
