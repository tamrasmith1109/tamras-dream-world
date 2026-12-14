import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';
import { categoryLabel, formatProductPrice } from '../data/defaults';
import {
  buildPinterestPinUrl,
  buildProductShareUrl,
  copyTextSafely,
} from '../utils/shareLinks';
import type {
  PageView,
  Product,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

interface PromoHelperPageProps {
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
}

type PromoAngle = 'sunlight' | 'gift' | 'room';

const ANGLE_OPTIONS: Array<{ id: PromoAngle; label: string }> = [
  { id: 'sunlight', label: 'Sunlight & Window Magic' },
  { id: 'gift', label: 'Perth Handmade Gift' },
  { id: 'room', label: 'Room Glow-Up' },
];

function buildTemplates(
  product: Product,
  settings: StoreSettings,
  angle: PromoAngle,
) {
  const priceLabel = formatProductPrice(product.price, settings).label;
  const productUrl = buildProductShareUrl(product, settings);
  const kindLabel = categoryLabel(product.category);
  const sizeText = product.dimensions || product.size || 'Handmade size';
  const materialsText = product.materials || 'Hand-knotted cord, beads & crystals';
  const coloursText = product.colours || 'Vibrant handmade palette';
  const stockNote =
    product.inStock === false || product.stockCount === 0
      ? 'Made to order in 5–10 business days from Perth, WA'
      : `Ready to ship from Perth, WA in 1–3 business days (${product.stockCount || 1} available)`;

  const pinterestTitle =
    angle === 'gift'
      ? `${product.name} | Handmade ${kindLabel} Gift from Perth, WA (${priceLabel})`
      : angle === 'room'
        ? `${product.name} — Boho ${kindLabel} Room Decor | ${coloursText}`
        : `${product.name} | Handmade ${kindLabel} in ${coloursText} (${priceLabel})`;

  const pinterestDescription = [
    `${product.name} — handmade by Tamra in Perth, Western Australia.`,
    product.details,
    `Colours: ${coloursText} | Size: ${sizeText} | Materials: ${materialsText}.`,
    `${stockNote}. Tracked Australia-wide shipping (free over AU$80).`,
    `Shop here: ${productUrl}`,
    `#HandmadeInPerth #AustralianHandmade #SunCatcher #DreamCatcher #BohoRoomDecor #CrystalSunCatcher #PerthSmallBusiness #GiftIdeasAustralia`,
  ].join('\n\n');

  const tiktokHook =
    angle === 'sunlight'
      ? `POV: Morning Perth sunlight hits your new ${product.name} and fills the whole room with sparkle ✨🌈`
      : angle === 'gift'
        ? `Stop scrolling if you need a unique handmade Australian gift under AU$60 🎁✨`
        : `One easy corner upgrade that instantly changes the whole vibe of your bedroom ✨🌙`;

  const tiktokCaption = [
    tiktokHook,
    ``,
    `Meet "${product.name}" — ${kindLabel.toLowerCase()} handmade by Tamra right here in Perth, WA.`,
    `• Price: ${priceLabel} AUD`,
    `• Size: ${sizeText}`,
    `• Colours: ${coloursText}`,
    `• ${stockNote}`,
    ``,
    `Tap the link in bio or visit ${productUrl} (custom colour orders open too!).`,
    ``,
    `#TamsDreamWorld #PerthHandmade #PerthSmallBusiness #CrystalSunCatcher #DreamCatcher #HandmadeAustralia #AussieSmallBusiness #RoomDecor #GiftIdeasAU`,
  ].join('\n');

  const fbTitle = `${product.name} — Handmade ${kindLabel} (${priceLabel}, Perth WA)`;
  const fbDescription = [
    `${product.name} — ${priceLabel} AUD`,
    `Handmade by Tamra in Perth, Western Australia (Tam's Dream World).`,
    ``,
    `${product.details}`,
    ``,
    `Details:`,
    `• Type: ${kindLabel}`,
    `• Colours: ${coloursText}`,
    `• Dimensions: ${sizeText}`,
    `• Materials: ${materialsText}`,
    `• Availability: ${stockNote}`,
    ``,
    `Tracked Australia-wide postage available (FREE tracked shipping on orders over AU$80) or order directly online with PayPal:`,
    productUrl,
    ``,
    `Custom colours available on request! (Decorative wall/window hanging only — not a toy; hang safely out of reach of babies & young children.)`,
  ].join('\n');

  return {
    productUrl,
    pinterestTitle,
    pinterestDescription,
    tiktokHook,
    tiktokCaption,
    fbTitle,
    fbDescription,
  };
}

export const PromoHelperPage: React.FC<PromoHelperPageProps> = ({
  products,
  settings,
  onNavigate,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string>(products[0]?.id || '');
  const [angle, setAngle] = useState<PromoAngle>('sunlight');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.colours.toLowerCase().includes(q) ||
        p.materials.toLowerCase().includes(q),
    );
  }, [products, searchTerm]);

  const activeProduct =
    products.find((p) => p.id === selectedId) ||
    filteredProducts[0] ||
    products[0];

  const templates = useMemo(
    () =>
      activeProduct
        ? buildTemplates(activeProduct, settings, angle)
        : null,
    [activeProduct, settings, angle],
  );

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2200);
    }
  };

  return (
    <section className="relative py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="min-h-[42px] px-4 py-2 rounded-full bg-white/5 hover:bg-[#00D4FF]/15 border border-[#00D4FF]/45 text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#00D4FF]" />
            Back to Storefront
          </button>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-[#FFD166] bg-[#FFD166]/10 border border-[#FFD166]/35 px-3 py-1.5 rounded-full">
            <Tag className="w-3.5 h-3.5" />
            Unlisted Maker Tool · Noindex
          </span>
        </div>

        <div className="space-y-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#00FF9D]">
            <Sparkles className="w-3.5 h-3.5" />
            Tam&apos;s Dream World Promo Helper
          </p>
          <h1 className="font-display font-black uppercase text-2xl sm:text-3xl heading-cosmic">
            Ready-to-Copy Social Captions
          </h1>
          <p className="text-sm text-[#E9D5FF]/85 max-w-2xl">
            Pick any handmade piece from your live catalog to generate instant, ready-to-paste
            Pinterest pin descriptions, TikTok/Reels hooks, and Facebook Marketplace listings —
            100% client-side with no API keys required.
          </p>
        </div>

        {/* Product Selector + Angle Switcher */}
        <div className="cosmic-panel rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-[#00D4FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter 48 pieces by name or colour..."
                aria-label="Filter catalog items"
                className="cosmic-input !py-2.5 !pl-10 !pr-4 text-sm"
              />
            </div>

            <div className="md:col-span-7">
              <select
                value={activeProduct?.id || ''}
                onChange={(e) => setSelectedId(e.target.value)}
                aria-label="Select product for caption generation"
                className="cosmic-input !py-2.5 !px-4 text-sm cursor-pointer"
              >
                {filteredProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatProductPrice(p.price, settings).label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF]/75 mr-1">
              Caption Angle:
            </span>
            {ANGLE_OPTIONS.map((opt) => {
              const active = angle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAngle(opt.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-display font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FF2E9A]/25 border-[#FF2E9A] text-white'
                      : 'bg-white/5 border-white/15 text-[#E9D5FF]/85 hover:border-[#00D4FF]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Product Preview + 3 Ready-to-Copy Cards */}
        {activeProduct && templates && (
          <div className="space-y-5">
            {/* Compact Product Reference Strip */}
            <div className="cosmic-card rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <img
                src={activeProduct.imageUrl}
                alt={activeProduct.imageAltText || activeProduct.name}
                className="w-20 h-24 rounded-xl object-cover border border-white/15 shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF]">
                  {categoryLabel(activeProduct.category)} ·{' '}
                  {formatProductPrice(activeProduct.price, settings).label}
                </p>
                <h2 className="font-display font-extrabold text-base sm:text-lg text-white">
                  {activeProduct.name}
                </h2>
                <p className="text-xs text-[#E9D5FF]/80 truncate">
                  {activeProduct.colours} · {activeProduct.dimensions || activeProduct.size}
                </p>
                <p className="text-xs text-[#7CF2C0] font-mono truncate">
                  {templates.productUrl}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <a
                  href={buildPinterestPinUrl(activeProduct, settings)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#FF2E9A]/20 hover:bg-[#FF2E9A]/35 border border-[#FF6FB5]/60 text-xs font-display font-bold uppercase tracking-wider text-white inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Pin Now
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy('url', templates.productUrl)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-[#00D4FF]/20 border border-white/15 text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'url' ? (
                    <Check className="w-3.5 h-3.5 text-[#00FF9D]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#00D4FF]" />
                  )}
                  {copiedKey === 'url' ? 'Copied URL!' : 'Copy Product URL'}
                </button>
              </div>
            </div>

            {/* 1. Pinterest Pin Card */}
            <div className="cosmic-panel rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-extrabold uppercase text-sm sm:text-base text-[#FF6FB5]">
                  1. Pinterest Pin Title &amp; Description
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy('pin-title', templates.pinterestTitle)}
                    className="min-h-[36px] px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'pin-title' ? (
                      <Check className="w-3.5 h-3.5 text-[#00FF9D]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === 'pin-title' ? 'Copied!' : 'Copy Title'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy('pin-desc', templates.pinterestDescription)}
                    className="min-h-[36px] px-3 py-1 rounded-full bg-[#FF2E9A]/20 hover:bg-[#FF2E9A]/35 border border-[#FF6FB5]/60 text-xs font-display font-bold uppercase tracking-wider text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'pin-desc' ? (
                      <Check className="w-3.5 h-3.5 text-[#00FF9D]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === 'pin-desc' ? 'Copied!' : 'Copy Description'}
                  </button>
                </div>
              </div>
              <div className="rounded-xl bg-[#070312]/90 border border-white/10 p-3 text-xs sm:text-sm font-semibold text-white">
                {templates.pinterestTitle}
              </div>
              <pre className="rounded-xl bg-[#070312]/90 border border-white/10 p-3.5 text-xs sm:text-sm text-[#E9D5FF] whitespace-pre-wrap font-sans leading-relaxed">
                {templates.pinterestDescription}
              </pre>
            </div>

            {/* 2. TikTok / Reels Card */}
            <div className="cosmic-panel rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-extrabold uppercase text-sm sm:text-base text-[#00D4FF]">
                  2. TikTok &amp; Instagram Reels Hook + Caption
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy('tt-hook', templates.tiktokHook)}
                    className="min-h-[36px] px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'tt-hook' ? (
                      <Check className="w-3.5 h-3.5 text-[#00FF9D]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === 'tt-hook' ? 'Copied!' : 'Copy Hook'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy('tt-caption', templates.tiktokCaption)}
                    className="min-h-[36px] px-3 py-1 rounded-full bg-[#00D4FF]/20 hover:bg-[#00D4FF]/35 border border-[#00D4FF]/60 text-xs font-display font-bold uppercase tracking-wider text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'tt-caption' ? (
                      <Check className="w-3.5 h-3.5 text-[#00FF9D]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === 'tt-caption' ? 'Copied!' : 'Copy Full Caption'}
                  </button>
                </div>
              </div>
              <pre className="rounded-xl bg-[#070312]/90 border border-white/10 p-3.5 text-xs sm:text-sm text-[#E9D5FF] whitespace-pre-wrap font-sans leading-relaxed">
                {templates.tiktokCaption}
              </pre>
            </div>

            {/* 3. Facebook Marketplace Card */}
            <div className="cosmic-panel rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-extrabold uppercase text-sm sm:text-base text-[#00FF9D]">
                  3. Facebook Marketplace Title &amp; Listing
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy('fb-title', templates.fbTitle)}
                    className="min-h-[36px] px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'fb-title' ? (
                      <Check className="w-3.5 h-3.5 text-[#00FF9D]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === 'fb-title' ? 'Copied!' : 'Copy Title'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy('fb-desc', templates.fbDescription)}
                    className="min-h-[36px] px-3 py-1 rounded-full bg-[#00FF9D]/20 hover:bg-[#00FF9D]/30 border border-[#00FF9D]/60 text-xs font-display font-bold uppercase tracking-wider text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'fb-desc' ? (
                      <Check className="w-3.5 h-3.5 text-[#00FF9D]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === 'fb-desc' ? 'Copied!' : 'Copy Listing'}
                  </button>
                </div>
              </div>
              <div className="rounded-xl bg-[#070312]/90 border border-white/10 p-3 text-xs sm:text-sm font-semibold text-white">
                {templates.fbTitle}
              </div>
              <pre className="rounded-xl bg-[#070312]/90 border border-white/10 p-3.5 text-xs sm:text-sm text-[#E9D5FF] whitespace-pre-wrap font-sans leading-relaxed">
                {templates.fbDescription}
              </pre>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
