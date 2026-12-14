import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  Heart,
  MapPin,
  Palette,
  Ruler,
  Share2,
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
import {
  buildPinterestPinUrl,
  shareOrCopyProductLink,
} from '../utils/shareLinks';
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
  onBuyNowWithPayPal: (product: Product, qty?: number) => void;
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
  onBuyNowWithPayPal,
  onOpenPolicy,
  onTrackProductClick,
}) => {
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);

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

  const handleShareCard = async (product: Product) => {
    const result = await shareOrCopyProductLink(product, settings);
    if (result !== 'failed') {
      setCopiedProductId(product.id);
      window.setTimeout(() => {
        setCopiedProductId((curr) => (curr === product.id ? null : curr));
      }, 2200);
    }
  };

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
                        <span className="text-[#7CF2C0]/80"> · {stockCount} Avail</span>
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
                      <h2 className="font-display font-extrabold text-[13px] sm:text-sm text-white group-hover:text-[#00D4FF] transition-colors leading-snug line-clamp-2 min-h-[2.4em]">
                        {product.name}
                      </h2>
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
                            openDetail();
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
