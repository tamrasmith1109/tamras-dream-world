import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gift,
  Heart,
  Search,
  Send,
  Share2,
  ShoppingCart,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  categoryLabel,
  formatProductPrice,
  getCustomOrderPrice,
} from '../data/defaults';
import { findProductBySlug, getProductSlug } from '../utils/productSlug';
import {
  sendTamEmailNotification,
  submitCustomerMessage,
} from '../utils/storeApi';
import type {
  AnalyticsProductAction,
  CustomPieceType,
  CustomSpec,
  PageView,
  Product,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

interface GiftHintConfiguratorPageProps {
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
  onAddToCart: (product: Product, qty?: number) => void;
  onBuyNowWithPayPal: (product: Product, qty?: number) => void;
  onAddCustomToCart: (spec: CustomSpec, openCheckoutImmediately: boolean) => void;
  onTrackProductClick?: (product: Product, action: AnalyticsProductAction) => void;
}

const FRAME_SHAPES = [
  { id: 'Circle Hoop', label: 'Circle Hoop', note: 'Classic balanced hoop (20–26cm)' },
  { id: 'Crescent Moon', label: 'Crescent Moon', note: 'Celestial curved moon silhouette' },
  { id: 'Five-Point Star', label: 'Five-Point Star', note: 'Dreamy star-woven centre web' },
  { id: 'Heart Frame', label: 'Heart Frame', note: 'Romantic handmade heart outline' },
  {
    id: 'Double / Triple Hoop',
    label: 'Double / Triple Hoop',
    note: 'Cascading statement drop (up to 80cm)',
  },
] as const;

const COLOUR_PALETTES = [
  { id: 'Blush Pink, Cream & Gold', label: 'Blush & Cream', swatch: '#FF6FB5' },
  { id: 'Forest Sage, Mint & Ivory', label: 'Sage & Ivory', swatch: '#00FF9D' },
  { id: 'Cosmic Violet, Lavender & Silver', label: 'Cosmic Violet', swatch: '#A855F7' },
  { id: 'Ocean Turquoise, Aqua & Sand', label: 'Coastal Turquoise', swatch: '#00D4FF' },
  { id: 'Crimson Sunset, Charcoal & Gold', label: 'Crimson Sunset', swatch: '#FB7185' },
  { id: 'Pure Ivory, Oat & Warm Timber', label: 'Coastal Ivory', swatch: '#F5EFE6' },
  { id: 'Seven-Chakra Rainbow Spectrum', label: 'Rainbow Chakra', swatch: '#FFD166' },
] as const;

const CRYSTAL_ACCENTS = [
  'K9 Clear Rainbow Prism',
  'Raw Amethyst & Violet Beads',
  'Rose Quartz Heart / Chips',
  'Copper Tree of Life Centre',
  'Seven-Chakra Stone Strand',
  'Feather-Free Cotton Tassels',
] as const;

export const GiftHintConfiguratorPage: React.FC<GiftHintConfiguratorPageProps> = ({
  products,
  settings,
  onNavigate,
  onAddToCart,
  onBuyNowWithPayPal,
  onAddCustomToCart,
  onTrackProductClick,
}) => {
  const [mode, setMode] = useState<'hint' | 'custom'>('hint');

  // Shared incoming hint state from ?item=<slug>&note=...
  const [incomingItemSlug, setIncomingItemSlug] = useState<string | null>(null);
  const [incomingNote, setIncomingNote] = useState<string>('');
  const [incomingFrom, setIncomingFrom] = useState<string>('');

  // Mode A: Drop a Gift Hint state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHintProductId, setSelectedHintProductId] = useState<string>(
    () => products[0]?.id || '',
  );
  const [senderName, setSenderName] = useState('');
  const [hintNote, setHintNote] = useState(
    'Just leaving this here in case you need an easy gift idea for me! Handmade in Perth ✨',
  );
  const [copiedLink, setCopiedLink] = useState(false);

  // Mode B: Custom Order Builder state
  const [pieceType, setPieceType] = useState<CustomPieceType>('Dream Catcher');
  const [frameShape, setFrameShape] = useState<string>(FRAME_SHAPES[1].id);
  const [colourPalette, setColourPalette] = useState<string>(COLOUR_PALETTES[0].id);
  const [customColourNotes, setCustomColourNotes] = useState('');
  const [crystalAccent, setCrystalAccent] = useState<string>(CRYSTAL_ACCENTS[0]);
  const [sizeTier, setSizeTier] = useState<'Small' | 'Medium' | 'Large'>('Small');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerDate, setCustomerDate] = useState('');
  const [extraNotes, setExtraNotes] = useState('');
  const [sendingInquiry, setSendingInquiry] = useState(false);
  const [inquiryFeedback, setInquiryFeedback] = useState('');
  const [inquiryError, setInquiryError] = useState('');

  // Read URL params (?item=<slug>&note=...&from=...&tab=custom) on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const itemParam = params.get('item')?.trim() || '';
      const noteParam = params.get('note')?.trim() || '';
      const fromParam = params.get('from')?.trim() || '';
      const tabParam = params.get('tab')?.trim().toLowerCase() || '';

      if (tabParam === 'custom') {
        setMode('custom');
      }
      if (itemParam) {
        setIncomingItemSlug(itemParam);
        const matched = findProductBySlug(products, itemParam);
        if (matched) {
          setSelectedHintProductId(matched.id);
        }
      }
      if (noteParam) {
        setIncomingNote(noteParam.slice(0, 280));
        setHintNote(noteParam.slice(0, 280));
      }
      if (fromParam) {
        setIncomingFrom(fromParam.slice(0, 60));
        setSenderName(fromParam.slice(0, 60));
      }
    } catch {
      // Ignore malformed query strings
    }
  }, [products]);

  const incomingProduct = useMemo(
    () => (incomingItemSlug ? findProductBySlug(products, incomingItemSlug) : undefined),
    [incomingItemSlug, products],
  );

  const selectedHintProduct = useMemo(
    () => products.find((p) => p.id === selectedHintProductId) || products[0],
    [products, selectedHintProductId],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      `${p.name} ${p.colours} ${p.materials}`.toLowerCase().includes(q),
    );
  }, [products, searchQuery]);

  const shareOrigin = useMemo(() => {
    const domain = (settings.domain || 'tamsdreamworld.com')
      .replace(/^https?:\/\//i, '')
      .replace(/\/+$/, '');
    return `https://${domain}`;
  }, [settings.domain]);

  const generatedHintUrl = useMemo(() => {
    if (!selectedHintProduct) return `${shareOrigin}/hint`;
    const slug = getProductSlug(selectedHintProduct);
    const params = new URLSearchParams();
    params.set('item', slug);
    if (hintNote.trim()) {
      params.set('note', hintNote.trim().slice(0, 220));
    }
    if (senderName.trim()) {
      params.set('from', senderName.trim().slice(0, 50));
    }
    return `${shareOrigin}/hint?${params.toString()}`;
  }, [selectedHintProduct, hintNote, senderName, shareOrigin]);

  const handleCopyHintLink = async () => {
    try {
      await navigator.clipboard.writeText(generatedHintUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback copy if clipboard restricted
      const input = document.getElementById('generated-hint-url') as HTMLInputElement | null;
      if (input) {
        input.select();
        document.execCommand('copy');
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2500);
      }
    }
  };

  const handleNativeShareHint = async () => {
    if (!selectedHintProduct) return;
    const text = hintNote.trim()
      ? `${hintNote.trim()} — ${selectedHintProduct.name}`
      : `Hint! I'd love this handmade piece from Tam's Dream World: ${selectedHintProduct.name}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Dream Gift Hint: ${selectedHintProduct.name}`,
          text,
          url: generatedHintUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported; fall back to copy
      }
    }
    await handleCopyHintLink();
  };

  const customPriceAud = getCustomOrderPrice(sizeTier);
  const fullColourSummary = customColourNotes.trim()
    ? `${colourPalette} (${customColourNotes.trim()})`
    : colourPalette;

  const customSpecSummary = useMemo(
    () =>
      [
        `Piece Type: ${pieceType}`,
        `Frame Shape: ${frameShape}`,
        `Size Tier: ${sizeTier} (AU$${customPriceAud})`,
        `Colour Palette: ${fullColourSummary}`,
        `Crystal / Material Accent: ${crystalAccent}`,
        customerDate.trim() ? `Needed By / Occasion: ${customerDate.trim()}` : null,
        extraNotes.trim() ? `Extra Notes: ${extraNotes.trim()}` : null,
      ]
        .filter(Boolean)
        .join('\n'),
    [
      pieceType,
      frameShape,
      sizeTier,
      customPriceAud,
      fullColourSummary,
      crystalAccent,
      customerDate,
      extraNotes,
    ],
  );

  const handleSendCustomInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryError('');
    setInquiryFeedback('');
    if (!customerName.trim() || !customerEmail.trim()) {
      setInquiryError('Please enter your name and email address so Tamra can reply.');
      return;
    }

    setSendingInquiry(true);
    const fullBody = `Custom Dream Piece Configurator Request\n---------------------------------------\n${customSpecSummary}`;
    try {
      await submitCustomerMessage({
        senderName: customerName.trim(),
        senderEmail: customerEmail.trim(),
        body: fullBody,
      });

      const notify = await sendTamEmailNotification({
        type: 'message',
        toEmail: settings.tamEmail?.trim() || '',
        replyTo: customerEmail.trim(),
        subject: `Custom ${frameShape} ${pieceType} Inquiry from ${customerName.trim()}`,
        summaryText: [
          `From: ${customerName.trim()} <${customerEmail.trim()}>`,
          '',
          fullBody,
        ].join('\n'),
      });

      setInquiryFeedback(
        notify.delivered
          ? 'Your custom design inquiry has been emailed straight to Tamra in Perth!'
          : 'Your custom design inquiry has been saved straight to Tamra’s studio inbox!',
      );
    } catch {
      setInquiryError('Unable to send inquiry right now—please try again or add to cart directly.');
    } finally {
      setSendingInquiry(false);
    }
  };

  const handleAddConfiguredCustomToCart = () => {
    const spec: CustomSpec = {
      pieceType,
      coloursWanted: fullColourSummary,
      size: sizeTier,
      budgetOrDate: customerDate.trim() || 'Flexible (5–10 business days)',
      description: `Frame Shape: ${frameShape} · Crystal Accent: ${crystalAccent}${
        extraNotes.trim() ? ` · Notes: ${extraNotes.trim()}` : ''
      }`,
      customerName: customerName.trim() || undefined,
      customerEmail: customerEmail.trim() || undefined,
    };
    onAddCustomToCart(spec, false);
  };

  const mailtoHref = useMemo(() => {
    const to = settings.tamEmail?.trim() || '';
    if (!to) return null;
    const subject = encodeURIComponent(
      `Custom ${frameShape} ${pieceType} Order Inquiry — Tam's Dream World`,
    );
    const body = encodeURIComponent(
      `Hi Tamra,\n\nI'd love to request a custom handmade piece with these details:\n\n${customSpecSummary}\n\nThanks!`,
    );
    return `mailto:${to}?subject=${subject}&body=${body}`;
  }, [settings.tamEmail, frameShape, pieceType, customSpecSummary]);

  return (
    <section
      aria-labelledby="gift-hint-heading"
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
            <span className="text-[#FFD166] font-bold">Gift Hint &amp; Custom Builder</span>
          </nav>
        </div>

        {/* Highlighted Incoming Shared Hint Banner (when opened via /hint?item=...&note=...) */}
        {incomingProduct && (
          <div className="rounded-[28px] p-[2px] bg-gradient-to-r from-[#FF2E9A] via-[#7B2FFF] to-[#00D4FF] shadow-[0_0_40px_rgba(255,46,154,0.3)]">
            <div className="rounded-[26px] bg-[#0B0420]/96 p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-4">
                <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-[#00D4FF]/45 bg-[#070312] max-w-[260px] mx-auto">
                  <img
                    src={incomingProduct.imageUrl}
                    alt={incomingProduct.imageAltText || incomingProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="md:col-span-8 space-y-4">
                <p className="text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#00FF9D] inline-flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#FF2E9A]" />
                  {incomingFrom
                    ? `${incomingFrom} Dropped You a Dream Gift Hint`
                    : 'Someone Dropped You a Dream Gift Hint'}
                </p>
                <h2 className="font-display font-black uppercase text-2xl sm:text-3xl heading-cosmic">
                  {incomingProduct.name}
                </h2>
                {incomingNote && (
                  <blockquote className="rounded-2xl bg-white/5 border border-[#FF6FB5]/35 p-4 text-sm sm:text-base text-white italic leading-relaxed">
                    &ldquo;{incomingNote}&rdquo;
                  </blockquote>
                )}
                <p className="text-sm text-[#E9D5FF]">
                  <strong className="text-[#FFD166] text-lg font-display font-black tabular-nums mr-2">
                    {formatProductPrice(incomingProduct.price, settings).label} AUD
                  </strong>
                  · {incomingProduct.dimensions || incomingProduct.size} · Ready-made in Perth, WA
                  (1–3 day tracked AU dispatch)
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onAddToCart(incomingProduct, 1)}
                    className="btn-neon-primary text-xs"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuyNowWithPayPal(incomingProduct, 1)}
                    className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#FFC439] hover:bg-[#FFD166] text-[#003087] font-display font-black text-xs tracking-tight inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Buy Now with</span>
                    <span className="font-black">
                      Pay<span className="text-[#0070BA]">Pal</span>
                    </span>
                  </button>
                  <a
                    href={`/product/${getProductSlug(incomingProduct)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onTrackProductClick?.(incomingProduct, 'view');
                      onNavigate('product', {
                        productSlug: getProductSlug(incomingProduct),
                      });
                    }}
                    className="btn-neon-outline text-xs"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Full Details
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Header + Mode Switcher */}
        <header className="space-y-4">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#FF6FB5]">
              Shareable Wishlist Link &amp; Bespoke Perth Studio Builder
            </p>
            <h1
              id="gift-hint-heading"
              className="font-display font-black uppercase text-2xl sm:text-4xl lg:text-5xl heading-cosmic leading-tight"
            >
              DROP A GIFT HINT OR BUILD YOUR CUSTOM PIECE
            </h1>
            <p className="text-sm sm:text-base text-[#E9D5FF] leading-relaxed">
              Send a partner or friend a direct link to the exact handmade piece you have your eye
              on—or design a bespoke dream catcher or sun catcher from AU$45.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Choose Gift Hint or Custom Order Builder"
            className="inline-flex flex-wrap gap-2 p-1.5 rounded-full bg-[#0E0626] border border-[#00D4FF]/40"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'hint'}
              onClick={() => setMode('hint')}
              className={`min-h-[42px] px-5 py-2 rounded-full text-xs sm:text-sm font-display font-extrabold uppercase tracking-wider inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                mode === 'hint'
                  ? 'bg-gradient-to-r from-[#FF2E9A] to-[#00D4FF] text-white shadow-[0_0_20px_rgba(255,46,154,0.45)]'
                  : 'text-[#E9D5FF] hover:text-white'
              }`}
            >
              <Gift className="w-4 h-4" />
              Drop a Gift Hint
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'custom'}
              onClick={() => setMode('custom')}
              className={`min-h-[42px] px-5 py-2 rounded-full text-xs sm:text-sm font-display font-extrabold uppercase tracking-wider inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                mode === 'custom'
                  ? 'bg-gradient-to-r from-[#00FF9D] to-[#00D4FF] text-[#070312] shadow-[0_0_20px_rgba(0,255,157,0.45)]'
                  : 'text-[#E9D5FF] hover:text-white'
              }`}
            >
              <Wand2 className="w-4 h-4" />
              Custom Order Builder (From AU$45)
            </button>
          </div>
        </header>

        {/* MODE A: DROP A GIFT HINT */}
        {mode === 'hint' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Step 1: Pick any of the 48 pieces */}
            <div className="lg:col-span-7 cosmic-panel p-5 sm:p-6 space-y-4 border-[#00D4FF]/40">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-display font-extrabold uppercase text-base text-[#00D4FF]">
                  1. Pick Your Favourite Piece ({products.length})
                </h2>
                <div className="relative sm:w-64">
                  <Search className="w-4 h-4 text-[#00D4FF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by colour or name..."
                    aria-label="Filter ready-made pieces for gift hint"
                    className="cosmic-input !pl-9 !py-2 !text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
                {filteredProducts.map((product) => {
                  const selected = selectedHintProduct?.id === product.id;
                  const priceLabel = formatProductPrice(product.price, settings).label;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => setSelectedHintProductId(product.id)}
                      className={`rounded-2xl overflow-hidden text-left border transition-all cursor-pointer flex flex-col bg-[#0B0420] ${
                        selected
                          ? 'border-[#FF2E9A] ring-2 ring-[#FF2E9A]/45'
                          : 'border-white/12 hover:border-[#00D4FF]/60'
                      }`}
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden bg-[#070312]">
                        <img
                          src={product.imageUrl}
                          alt={product.imageAltText || product.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2.5 space-y-0.5">
                        <p className="font-display font-bold text-xs text-white line-clamp-2 leading-snug">
                          {product.name}
                        </p>
                        <p className="text-xs font-display font-black text-[#FFD166] tabular-nums">
                          {priceLabel}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Personalize Note & Copy Shareable Link */}
            <div className="lg:col-span-5 cosmic-panel p-5 sm:p-6 space-y-5 border-[#FF2E9A]/45">
              <h2 className="font-display font-extrabold uppercase text-base text-[#FF6FB5]">
                2. Personalise &amp; Share Your Hint Link
              </h2>

              {selectedHintProduct && (
                <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#070312]/80 border border-white/10">
                  <img
                    src={selectedHintProduct.imageUrl}
                    alt={selectedHintProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-20 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[11px] text-[#7CF2C0]">
                      {categoryLabel(selectedHintProduct.category)}
                    </p>
                    <p className="font-display font-extrabold text-sm text-white truncate">
                      {selectedHintProduct.name}
                    </p>
                    <p className="text-sm font-display font-black text-[#FFD166] tabular-nums">
                      {formatProductPrice(selectedHintProduct.price, settings).label} AUD
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="hint-sender-name"
                    className="block text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] mb-1.5"
                  >
                    Your Name (Optional)
                  </label>
                  <input
                    id="hint-sender-name"
                    type="text"
                    maxLength={50}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g. Sarah"
                    className="cosmic-input !py-2.5"
                  />
                </div>

                <div>
                  <label
                    htmlFor="hint-personal-note"
                    className="block text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] mb-1.5"
                  >
                    Personal Hint Note
                  </label>
                  <textarea
                    id="hint-personal-note"
                    rows={3}
                    maxLength={220}
                    value={hintNote}
                    onChange={(e) => setHintNote(e.target.value)}
                    placeholder="Add a playful birthday, anniversary, or Mother's Day note..."
                    className="cosmic-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="generated-hint-url"
                    className="block text-xs font-display font-bold uppercase tracking-wider text-[#7CF2C0] mb-1.5"
                  >
                    Ready-to-Text Shareable Link
                  </label>
                  <input
                    id="generated-hint-url"
                    type="text"
                    readOnly
                    value={generatedHintUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="cosmic-input !text-xs font-mono !py-2.5 text-[#00D4FF]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyHintLink()}
                  className="btn-neon-primary flex-1 text-xs"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4" />
                      Hint Link Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Hint Link
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleNativeShareHint()}
                  className="btn-neon-blue text-xs"
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </button>
              </div>

              {selectedHintProduct && (
                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <a
                    href={`/product/${getProductSlug(selectedHintProduct)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('product', {
                        productSlug: getProductSlug(selectedHintProduct),
                      });
                    }}
                    className="text-[#00D4FF] hover:text-white font-display font-bold uppercase tracking-wider"
                  >
                    View Product Page →
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setIncomingItemSlug(getProductSlug(selectedHintProduct));
                      setIncomingNote(hintNote.trim());
                      setIncomingFrom(senderName.trim());
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-[#FF6FB5] hover:text-white font-display font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Preview Hint Card ↑
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE B: CUSTOM ORDER BUILDER (FROM AU$45) */}
        {mode === 'custom' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Configurator Options */}
            <div className="lg:col-span-7 cosmic-panel p-5 sm:p-7 space-y-6 border-[#00FF9D]/40">
              {/* Piece Type & Size Tier */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-display font-extrabold uppercase tracking-wider text-[#00D4FF]">
                    1. Piece Type
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        'Dream Catcher',
                        'Sun Catcher',
                        'Macrame Wall Hanging',
                      ] as const
                    ).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setPieceType(t)}
                        className={`min-h-[42px] px-4 py-2 rounded-xl border text-left text-xs font-display font-bold uppercase tracking-wider transition-all cursor-pointer ${
                          pieceType === t
                            ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-white'
                            : 'bg-white/5 border-white/12 text-[#E9D5FF] hover:border-[#00D4FF]/50'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-display font-extrabold uppercase tracking-wider text-[#00FF9D]">
                    2. Size &amp; Price Tier
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        { id: 'Small', label: 'Small · AU$45', sub: '~35–55cm drop' },
                        { id: 'Medium', label: 'Medium · AU$55', sub: '~65–72cm drop' },
                        { id: 'Large', label: 'Large · AU$65', sub: '~75–85cm statement' },
                      ] as const
                    ).map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setSizeTier(tier.id)}
                        className={`min-h-[42px] px-4 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          sizeTier === tier.id
                            ? 'bg-[#00FF9D]/20 border-[#00FF9D] text-white'
                            : 'bg-white/5 border-white/12 text-[#E9D5FF] hover:border-[#00FF9D]/50'
                        }`}
                      >
                        <span className="text-xs font-display font-extrabold uppercase tracking-wider">
                          {tier.label}
                        </span>
                        <span className="text-[11px] text-[#7CF2C0]">{tier.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Frame Shape */}
              <div className="space-y-2.5">
                <p className="text-xs font-display font-extrabold uppercase tracking-wider text-[#FF6FB5]">
                  3. Choose Frame Shape
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {FRAME_SHAPES.map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => setFrameShape(shape.id)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        frameShape === shape.id
                          ? 'bg-[#FF2E9A]/20 border-[#FF2E9A] text-white'
                          : 'bg-white/5 border-white/12 text-[#E9D5FF] hover:border-[#FF6FB5]/55'
                      }`}
                    >
                      <span className="block font-display font-extrabold text-xs uppercase tracking-wider">
                        {shape.label}
                      </span>
                      <span className="block text-[11px] text-[#E9D5FF]/70 mt-0.5">
                        {shape.note}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Colour Palette */}
              <div className="space-y-2.5">
                <p className="text-xs font-display font-extrabold uppercase tracking-wider text-[#FFD166]">
                  4. Pick Colour Palette
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {COLOUR_PALETTES.map((pal) => (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => setColourPalette(pal.id)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                        colourPalette === pal.id
                          ? 'bg-[#FFD166]/18 border-[#FFD166] text-white'
                          : 'bg-white/5 border-white/12 text-[#E9D5FF] hover:border-[#FFD166]/55'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-4 h-4 rounded-full shrink-0 border border-white/40"
                        style={{ backgroundColor: pal.swatch }}
                      />
                      <span className="text-xs font-display font-bold truncate">
                        {pal.label}
                      </span>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={customColourNotes}
                  onChange={(e) => setCustomColourNotes(e.target.value)}
                  placeholder="Optional custom colour match (e.g. dusty terracotta + gold accents)..."
                  aria-label="Custom colour notes"
                  className="cosmic-input !py-2.5 !text-sm"
                />
              </div>

              {/* Crystal Accent */}
              <div className="space-y-2.5">
                <p className="text-xs font-display font-extrabold uppercase tracking-wider text-[#C084FC]">
                  5. Select Crystal or Finishing Accent
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CRYSTAL_ACCENTS.map((accent) => (
                    <button
                      key={accent}
                      type="button"
                      onClick={() => setCrystalAccent(accent)}
                      className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-left text-xs font-display font-bold transition-all cursor-pointer ${
                        crystalAccent === accent
                          ? 'bg-[#A855F7]/25 border-[#C084FC] text-white'
                          : 'bg-white/5 border-white/12 text-[#E9D5FF] hover:border-[#C084FC]/55'
                      }`}
                    >
                      {accent}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Live Custom Spec Summary & Inquiry / Add to Cart */}
            <div className="lg:col-span-5 cosmic-panel p-5 sm:p-7 space-y-5 border-[#FF2E9A]/45">
              <div className="space-y-1">
                <p className="text-xs font-display font-extrabold uppercase tracking-[0.18em] text-[#7CF2C0] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#FFD166]" />
                  Handmade in Perth · 5–10 Business Days
                </p>
                <h2 className="font-display font-black uppercase text-xl sm:text-2xl text-white">
                  Your Custom Blueprint
                </h2>
              </div>

              <div className="rounded-2xl bg-[#070312]/85 border border-white/12 p-4 space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-[#E9D5FF]/70">Piece Type</span>
                  <span className="font-bold text-white text-right">{pieceType}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#E9D5FF]/70">Frame Shape</span>
                  <span className="font-bold text-white text-right">{frameShape}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#E9D5FF]/70">Colour Palette</span>
                  <span className="font-bold text-white text-right">{fullColourSummary}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#E9D5FF]/70">Crystal Accent</span>
                  <span className="font-bold text-white text-right">{crystalAccent}</span>
                </div>
                <div className="pt-2.5 mt-2 border-t border-white/10 flex justify-between items-baseline">
                  <span className="text-[#7CF2C0] font-display font-bold uppercase text-xs">
                    Estimated Price ({sizeTier})
                  </span>
                  <span className="font-display font-black text-xl text-[#FFD166] tabular-nums">
                    AU${customPriceAud}.00
                  </span>
                </div>
              </div>

              {/* Quick Add to Cart Option */}
              <button
                type="button"
                onClick={handleAddConfiguredCustomToCart}
                className="btn-neon-green w-full text-xs"
              >
                <ShoppingCart className="w-4 h-4" />
                Add Custom Piece to Cart (AU${customPriceAud})
              </button>

              {/* Direct Inquiry Form Pre-Filled with Exact Custom Specs */}
              <form
                onSubmit={handleSendCustomInquiry}
                className="pt-4 border-t border-white/10 space-y-3"
              >
                <p className="text-xs font-display font-extrabold uppercase tracking-wider text-[#00D4FF]">
                  Or Send These Exact Specs Straight to Tamra
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Name *"
                    aria-label="Your Name"
                    className="cosmic-input !py-2.5 !text-sm"
                  />
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Your Email *"
                    aria-label="Your Email"
                    className="cosmic-input !py-2.5 !text-sm"
                  />
                </div>

                <input
                  type="text"
                  value={customerDate}
                  onChange={(e) => setCustomerDate(e.target.value)}
                  placeholder="Occasion or ideal date (optional, e.g. Birthday 28 Dec)"
                  aria-label="Occasion or target date"
                  className="cosmic-input !py-2.5 !text-sm"
                />

                <textarea
                  rows={2}
                  value={extraNotes}
                  onChange={(e) => setExtraNotes(e.target.value)}
                  placeholder="Any room details, gift note, or feather-free preference..."
                  aria-label="Extra custom notes"
                  className="cosmic-input !text-sm"
                />

                {inquiryError && (
                  <p className="text-xs text-[#FF6FB5] font-semibold">{inquiryError}</p>
                )}
                {inquiryFeedback && (
                  <p className="text-xs text-[#00FF9D] font-semibold inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{inquiryFeedback}</span>
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={sendingInquiry}
                    className="btn-neon-primary flex-1 text-xs disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    {sendingInquiry ? 'Sending Inquiry...' : 'Email Custom Specs to Tamra'}
                  </button>
                  {mailtoHref && (
                    <a
                      href={mailtoHref}
                      className="btn-neon-outline !px-4 text-xs"
                      title="Open in your email app"
                    >
                      <Heart className="w-3.5 h-3.5" />
                      Mail App
                    </a>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
