import React, { useState } from 'react';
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
} from 'lucide-react';
import type { Product, ProductCategory, StoreSettings } from '../types';
import { categoryLabel, formatProductPrice } from '../data/defaults';

interface ShopSectionProps {
  products: Product[];
  settings: StoreSettings;
  selectedCategory: 'all' | ProductCategory;
  onSelectCategory: (cat: 'all' | ProductCategory) => void;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, qty?: number) => void;
}

const FILTER_TABS: Array<{ id: 'all' | ProductCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'sun_catcher', label: 'Sun Catchers' },
  { id: 'dream_catcher', label: 'Dream Catchers' },
  { id: 'custom', label: 'Custom' },
];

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
  selectedCategory,
  onSelectCategory,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
}) => {
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [selectedColour, setSelectedColour] = useState<string>('all');

  const categoryFiltered =
    selectedCategory === 'all'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  const filteredProducts = categoryFiltered.filter((p) =>
    matchesColourFilter(p, selectedColour),
  );

  const openDetail = (product: Product) => {
    setActiveProduct(product);
    setModalQty(1);
  };

  return (
    <section id="shop" className="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FF2E9A]/15 border border-[#FF2E9A]/55 text-[#FF6FB5] text-xs font-display font-extrabold uppercase tracking-[0.2em]">
            <Sparkles className="w-3.5 h-3.5 text-[#00FF9D]" />
            Handmade Cosmic Catalogue
            <Sparkles className="w-3.5 h-3.5 text-[#00D4FF]" />
          </div>
          <h2 className="font-display font-black uppercase text-4xl sm:text-5xl lg:text-6xl heading-cosmic">
            SHOP THE DREAM GALLERY
          </h2>
          <p className="text-[#E9D5FF] text-base sm:text-lg">
            Every sun catcher and dream catcher is crafted by hand with{' '}
            <span className="text-[#00D4FF] font-semibold">electric colour</span>,{' '}
            <span className="text-[#FF6FB5] font-semibold">sparkling prisms</span>, and{' '}
            <span className="text-[#00FF9D] font-semibold">one-of-a-kind magic</span>.
          </p>
        </div>

        {/* Filter Chips: All / Sun Catchers / Dream Catchers / Custom */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-5">
          {FILTER_TABS.map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectCategory(tab.id)}
                className={
                  active
                    ? 'btn-neon-primary text-xs sm:text-sm px-6'
                    : 'btn-neon-outline text-xs sm:text-sm px-6 border-[#00D4FF]/60 text-[#E9D5FF] hover:border-[#FF2E9A]'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Colour Filter Chips (powered by product colourTags) */}
        {selectedCategory !== 'custom' && (
          <div className="mb-10 space-y-2.5 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {COLOUR_FILTERS.map((cf) => {
                const active = selectedColour === cf.id;
                return (
                  <button
                    key={cf.id}
                    type="button"
                    onClick={() => setSelectedColour(cf.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-display font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#FF2E9A]/35 via-[#7B2FFF]/40 to-[#00D4FF]/35 border-[#00FF9D] text-white shadow-[0_0_14px_rgba(0,255,157,0.45)]'
                        : 'bg-[#0B041D]/80 border-white/15 text-[#E9D5FF]/90 hover:border-[#FF6FB5]/70 hover:text-white'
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
            <p className="text-xs text-[#7CF2C0]/90 font-display font-semibold tracking-wider uppercase">
              Showing {filteredProducts.length} of {products.length} handmade creations
            </p>
          </div>
        )}

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="cosmic-panel p-10 text-center max-w-xl mx-auto space-y-5">
            <Wand2 className="w-10 h-10 text-[#00FF9D] mx-auto" />
            <h3 className="font-display font-extrabold uppercase text-2xl heading-cosmic">
              {selectedCategory === 'custom'
                ? 'Want A Custom Creation?'
                : 'No Matching Pieces Found'}
            </h3>
            <p className="text-[#E9D5FF] text-sm sm:text-base">
              {selectedCategory === 'custom'
                ? 'Design your own custom sun catcher or dream catcher in any colours, size, and vibe you want—Tam will make it just for you!'
                : 'Try clearing your colour filter or view all handmade pieces below.'}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {selectedCategory === 'custom' ? (
                <a href="#custom-orders" className="btn-neon-green text-sm">
                  <Wand2 className="w-4 h-4" />
                  Build Your Custom Piece
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('all');
                    setSelectedColour('all');
                  }}
                  className="btn-neon-blue text-sm"
                >
                  Show All Creations
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
            {filteredProducts.map((product) => {
              const isLiked = wishlistIds.includes(product.id);
              const priceInfo = formatProductPrice(product.price, settings);

              return (
                <article
                  key={product.id}
                  className="cosmic-card flex flex-col overflow-hidden group rounded-2xl"
                >
                  {/* Compact Portrait Image Frame */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0A041A] border-b border-[#7B2FFF]/40">
                    <button
                      type="button"
                      onClick={() => openDetail(product)}
                      className="block w-full h-full cursor-pointer text-left"
                      aria-label={`View details for ${product.name}`}
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.imageAltText || product.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </button>

                    {/* Top-left Category Label */}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-display font-extrabold uppercase tracking-wider bg-[#070312]/85 text-[#00D4FF] border border-[#00D4FF]/60 backdrop-blur-md">
                      {categoryLabel(product.category)}
                    </span>

                    {/* Top-right Heart Button */}
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      aria-label={
                        isLiked
                          ? `Remove ${product.name} from favourites`
                          : `Save ${product.name} to favourites`
                      }
                      className={`absolute top-2 right-2 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all cursor-pointer ${
                        isLiked
                          ? 'bg-[#FF2E9A] border-white text-white shadow-[0_0_16px_rgba(255,46,154,0.9)]'
                          : 'bg-[#070312]/75 border-[#FF6FB5]/60 text-[#FF6FB5] hover:bg-[#FF2E9A]/25'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Compact Grid Card Body */}
                  <div className="p-2.5 sm:p-3.5 flex flex-col flex-1 justify-between gap-2.5">
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => openDetail(product)}
                        className="text-left block w-full cursor-pointer"
                      >
                        <h3 className="font-display font-extrabold text-xs sm:text-sm text-white group-hover:text-[#00D4FF] transition-colors leading-snug line-clamp-2">
                          {product.name}
                        </h3>
                      </button>

                      <div className="space-y-0.5 text-[11px] text-[#E9D5FF]/90">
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

                    {/* Price + Compact Actions */}
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={
                            priceInfo.isComingSoon
                              ? 'font-display font-extrabold text-[10px] sm:text-xs uppercase tracking-wide text-[#00FF9D] truncate'
                              : 'font-display font-black text-sm sm:text-base text-[#FFD166] tabular-nums'
                          }
                        >
                          {priceInfo.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => openDetail(product)}
                          aria-label={`View full specs for ${product.name}`}
                          className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] transition-colors cursor-pointer shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Specs
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onAddToCart(product, 1)}
                        className="btn-neon-primary w-full !min-h-[36px] !py-1.5 !px-2.5 text-[10px] sm:text-xs"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {priceInfo.isComingSoon ? 'Enquire / Cart' : 'Add to Cart'}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. Product Detail Modal */}
      {activeProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#04010C]/85 backdrop-blur-md overflow-y-auto"
          onClick={() => setActiveProduct(null)}
        >
          <div
            className="cosmic-panel w-full max-w-4xl overflow-hidden my-auto border-[#00D4FF]/60 shadow-[0_0_60px_rgba(255,46,154,0.35),0_0_60px_rgba(0,212,255,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left Big Image */}
              <div className="md:col-span-6 relative bg-[#080316] min-h-[300px] sm:min-h-[420px] flex items-center justify-center">
                <img
                  src={activeProduct.imageUrl}
                  alt={activeProduct.imageAltText || activeProduct.name}
                  className="w-full h-full max-h-[600px] object-contain"
                />
                <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#070312]/85 border border-[#00FF9D]/70 text-[#00FF9D] text-xs font-display font-extrabold uppercase tracking-wider">
                  {categoryLabel(activeProduct.category)}
                </span>
              </div>

              {/* Right Contiguous Purchase Module */}
              <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6 relative">
                <button
                  type="button"
                  onClick={() => setActiveProduct(null)}
                  aria-label="Close product details"
                  className="absolute top-4 right-4 icon-btn-neon w-10 h-10"
                >
                  <X className="w-5 h-5 text-[#FF6FB5]" />
                </button>

                <div className="space-y-4 pr-10">
                  <h3
                    id="pdp-title"
                    className="font-display font-black uppercase text-2xl sm:text-3xl heading-cosmic leading-tight"
                  >
                    {activeProduct.name}
                  </h3>

                  {(() => {
                    const pInfo = formatProductPrice(activeProduct.price, settings);
                    return (
                      <div className="flex items-center gap-3">
                        <span
                          className={
                            pInfo.isComingSoon
                              ? 'px-4 py-1.5 rounded-full bg-[#00FF9D]/15 border border-[#00FF9D]/60 text-[#00FF9D] font-display font-extrabold text-sm uppercase tracking-wider'
                              : 'font-display font-black text-3xl text-[#FFD166] tabular-nums'
                          }
                        >
                          {pInfo.label}
                        </span>
                      </div>
                    );
                  })()}

                  <p className="text-[#E9D5FF] text-sm sm:text-base leading-relaxed">
                    {activeProduct.details}
                  </p>

                  {/* Full Specs Box */}
                  <div className="rounded-2xl bg-white/5 border border-[#7B2FFF]/45 p-4 space-y-2.5 text-sm">
                    <div className="flex items-start gap-2.5">
                      <Palette className="w-4 h-4 text-[#FF2E9A] shrink-0 mt-1" />
                      <div>
                        <span className="text-[#FF6FB5] font-bold uppercase text-xs tracking-wider block">
                          Colours
                        </span>
                        <span className="text-white">{activeProduct.colours}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Ruler className="w-4 h-4 text-[#00D4FF] shrink-0 mt-1" />
                      <div>
                        <span className="text-[#00D4FF] font-bold uppercase text-xs tracking-wider block">
                          Size
                        </span>
                        <span className="text-white">{activeProduct.size}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Layers className="w-4 h-4 text-[#00FF9D] shrink-0 mt-1" />
                      <div>
                        <span className="text-[#00FF9D] font-bold uppercase text-xs tracking-wider block">
                          Materials
                        </span>
                        <span className="text-white">{activeProduct.materials}</span>
                      </div>
                    </div>
                    {activeProduct.whatsIncluded?.trim() && (
                      <div className="flex items-start gap-2.5">
                        <Gift className="w-4 h-4 text-[#FFD166] shrink-0 mt-1" />
                        <div>
                          <span className="text-[#FFD166] font-bold uppercase text-xs tracking-wider block">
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
                          <span className="text-[#7CF2C0] font-bold uppercase text-xs tracking-wider block">
                            Care
                          </span>
                          <span className="text-white whitespace-pre-line">
                            {activeProduct.care}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quantity + Add to Cart + Wishlist */}
                <div className="space-y-3 pt-2 border-t border-white/10">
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
                      <span className="w-8 text-center font-display font-black text-white">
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

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onAddToCart(activeProduct, modalQty);
                        setActiveProduct(null);
                      }}
                      className="btn-neon-primary flex-1 text-sm"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      Enquire / Add to Cart
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleWishlist(activeProduct.id)}
                      className="btn-neon-outline text-sm px-5"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          wishlistIds.includes(activeProduct.id) ? 'fill-current' : ''
                        }`}
                      />
                      {wishlistIds.includes(activeProduct.id) ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
