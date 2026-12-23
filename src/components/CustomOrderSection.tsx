import React, { useState } from 'react';
import {
  Wand2,
  Sparkles,
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Mail,
  Clock,
  MapPin,
  DollarSign,
} from 'lucide-react';
import { getCustomOrderPrice } from '../data/defaults';
import type {
  CustomPieceType,
  CustomSpec,
  PageView,
  ShopCategoryFilter,
} from '../types';

interface CustomOrderSectionProps {
  onAddCustomToCart: (spec: CustomSpec, openCheckoutImmediately: boolean) => void;
  onNavigate: (
    page: PageView,
    opts?: { category?: ShopCategoryFilter; scrollToShop?: boolean },
  ) => void;
}

const PIECE_TYPE_OPTIONS: Array<{
  id: CustomPieceType;
  sub: string;
}> = [
  { id: 'Sun Catcher', sub: 'Window prism crystals & charms (~35–50cm drop)' },
  { id: 'Dream Catcher', sub: 'Hand-woven hoop web, beads & feathers' },
  { id: 'Macrame Wall Hanging', sub: 'Knotted cotton cord, beads & tassels' },
];

const COLOUR_MIX_OPTIONS: Array<{
  label: string;
  swatch: string;
}> = [
  {
    label: 'Pink, White & Gold',
    swatch: 'linear-gradient(135deg,#FF6FB5,#FFF1F7,#F59E0B)',
  },
  {
    label: 'Purple, Lavender & Silver',
    swatch: 'linear-gradient(135deg,#9333EA,#C4B5FD,#E2E8F0)',
  },
  {
    label: 'Electric Blue, Aqua & White',
    swatch: 'linear-gradient(135deg,#0284C7,#22D3EE,#F8FAFC)',
  },
  {
    label: 'Forest Green, Mint & Cream',
    swatch: 'linear-gradient(135deg,#059669,#6EE7B7,#FEF3C7)',
  },
  {
    label: 'Rainbow & Warm Cream',
    swatch: 'linear-gradient(90deg,#EF4444,#F59E0B,#10B981,#3B82F6,#A855F7)',
  },
  {
    label: 'Black, Green & Silver',
    swatch: 'linear-gradient(135deg,#111827,#10B981,#CBD5E1)',
  },
  {
    label: 'Earthy Brown, Tan & Cream',
    swatch: 'linear-gradient(135deg,#92400E,#D97706,#FEF3C7)',
  },
  {
    label: 'Red, Black & White',
    swatch: 'linear-gradient(135deg,#DC2626,#111827,#F8FAFC)',
  },
];

const SIZE_OPTIONS: Array<{
  id: 'Small' | 'Medium' | 'Large';
  dims: string;
  priceLabel: string;
}> = [
  { id: 'Small', dims: '~15cm hoop / 35cm drop', priceLabel: 'AU$45.00' },
  { id: 'Medium', dims: '~20cm hoop / 55cm drop', priceLabel: 'AU$55.00' },
  { id: 'Large', dims: '~26cm hoop / 75cm drop', priceLabel: 'AU$65.00' },
];

export const CustomOrderSection: React.FC<CustomOrderSectionProps> = ({
  onAddCustomToCart,
  onNavigate,
}) => {
  const [pieceType, setPieceType] = useState<CustomPieceType | ''>('Dream Catcher');
  const [selectedColourMix, setSelectedColourMix] = useState<string>('');
  const [size, setSize] = useState<'Small' | 'Medium' | 'Large' | ''>('Medium');
  const [notes, setNotes] = useState('');
  const [budgetOrDate, setBudgetOrDate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [error, setError] = useState('');
  const [addedBanner, setAddedBanner] = useState(false);

  const resolvedSize = size || 'Medium';
  const currentPrice = getCustomOrderPrice(resolvedSize);
  const selectedSizeInfo =
    SIZE_OPTIONS.find((s) => s.id === resolvedSize) || SIZE_OPTIONS[1];

  const handleAction = (openCheckoutImmediately: boolean) => {
    setError('');
    if (!pieceType) {
      setError('Step 1: Please choose your piece type.');
      return;
    }
    if (!selectedColourMix) {
      setError('Step 2: Please select a colour mix.');
      return;
    }
    if (!size) {
      setError('Step 3: Please choose a hoop or drop size.');
      return;
    }

    onAddCustomToCart(
      {
        pieceType,
        coloursWanted: selectedColourMix,
        size,
        budgetOrDate: budgetOrDate.trim(),
        description: notes.trim(),
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
      },
      openCheckoutImmediately,
    );

    setNotes('');
    setBudgetOrDate('');
    setAddedBanner(true);
    setTimeout(() => setAddedBanner(false), 4000);
  };

  return (
    <section
      id="custom-orders"
      className="relative py-8 sm:py-14 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-5xl mx-auto space-y-7">
        {/* Clean Subpage Breadcrumb Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home', { category: 'all' })}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-[#00D4FF]/45 hover:border-[#FF2E9A] text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#00D4FF]" />
            Back to Shop
          </button>

          <div className="flex items-center gap-2 text-xs text-[#E9D5FF]/70 font-display uppercase tracking-wider">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#00D4FF] cursor-pointer"
            >
              Home
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#FF6FB5] font-bold">Custom Orders</span>
          </div>
        </div>

        {/* Plain, Warm Heading */}
        <div className="text-center max-w-3xl mx-auto space-y-3.5">
          <div className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#00FF9D]">
            <Wand2 className="w-3.5 h-3.5 text-[#FF2E9A]" />
            Handmade To Order By Tamra
          </div>
          <h1 className="font-display font-black uppercase text-3xl sm:text-5xl lg:text-6xl heading-cosmic">
            CUSTOM DREAM CATCHERS &amp; SUN CATCHERS
          </h1>
          <p className="text-[#E9D5FF] text-base sm:text-lg leading-relaxed">
            Pick your piece type, colour mix, and size below. Tamra weaves every
            custom piece by hand in Perth, Western Australia and posts it safely to
            your door with tracking.
          </p>
        </div>

        {/* Starting AUD Price & Turnaround Bar Directly Above the Form */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="rounded-2xl bg-[#0D0522]/92 border border-[#FFD166]/45 p-4 sm:p-5 flex items-start gap-3">
            <DollarSign className="w-5 h-5 text-[#FFD166] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#FFD166]">
                Starting Price
              </p>
              <p className="font-display font-black text-lg text-white tabular-nums">
                From AU$45.00
              </p>
              <p className="text-xs text-[#E9D5FF]/80">
                Small AU$45 · Medium AU$55 · Large AU$65
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0D0522]/92 border border-[#00D4FF]/45 p-4 sm:p-5 flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#00D4FF] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#00D4FF]">
                Estimated Turnaround
              </p>
              <p className="font-display font-black text-lg text-white">
                5–10 Business Days
              </p>
              <p className="text-xs text-[#E9D5FF]/80">
                Made by hand by Tamra before dispatch
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0D0522]/92 border border-[#00FF9D]/45 p-4 sm:p-5 flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#00FF9D] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#00FF9D]">
                Ships From Perth, WA
              </p>
              <p className="font-display font-black text-lg text-white">
                AU$9.95 Flat · Free $80+
              </p>
              <p className="text-xs text-[#E9D5FF]/80">
                Tracked Australia Post delivery Australia-wide
              </p>
            </div>
          </div>
        </div>

        {/* Structured Custom Order Form */}
        <div className="rounded-[30px] p-[2px] bg-gradient-to-r from-[#00D4FF] via-[#FF2E9A] to-[#00FF9D] shadow-[0_0_45px_rgba(255,46,154,0.22)]">
          <div className="rounded-[28px] bg-[#0B041F]/96 p-5 sm:p-9 space-y-7">
            {/* REQUIRED INPUT 1: Piece Type */}
            <div className="space-y-3">
              <label className="block font-display font-extrabold uppercase text-xs sm:text-sm tracking-[0.14em] text-[#00D4FF]">
                1. Piece Type * <span className="text-[#E9D5FF]/70 font-normal normal-case tracking-normal">(Required)</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PIECE_TYPE_OPTIONS.map((opt) => {
                  const active = pieceType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setPieceType(opt.id);
                        setError('');
                      }}
                      className={`min-h-[68px] p-4 rounded-2xl text-left border transition-all cursor-pointer flex flex-col justify-center gap-1 ${
                        active
                          ? 'bg-gradient-to-r from-[#FF2E9A]/85 to-[#7B2FFF]/90 border-white text-white shadow-[0_0_24px_rgba(255,46,154,0.5)]'
                          : 'bg-white/5 border-[#7B2FFF]/45 text-[#E9D5FF] hover:border-[#00D4FF]'
                      }`}
                    >
                      <span className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wide">
                        {opt.id}
                      </span>
                      <span
                        className={`text-xs leading-snug ${
                          active ? 'text-white/90' : 'text-[#E9D5FF]/75'
                        }`}
                      >
                        {opt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* REQUIRED INPUT 2: Colour Mix */}
            <div className="space-y-3">
              <label className="block font-display font-extrabold uppercase text-xs sm:text-sm tracking-[0.14em] text-[#FF6FB5]">
                2. Colour Mix * <span className="text-[#E9D5FF]/70 font-normal normal-case tracking-normal">(Required — tap one palette)</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {COLOUR_MIX_OPTIONS.map((mix) => {
                  const active = selectedColourMix === mix.label;
                  return (
                    <button
                      key={mix.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedColourMix(mix.label);
                        setError('');
                      }}
                      className={`min-h-[50px] px-3.5 py-2.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                        active
                          ? 'bg-[#FF2E9A]/25 border-[#FF6FB5] text-white shadow-[0_0_18px_rgba(255,46,154,0.55)]'
                          : 'bg-white/5 border-white/15 text-[#E9D5FF] hover:border-[#FF6FB5]/65'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-5 h-5 rounded-full border border-white/60 shrink-0"
                        style={{ background: mix.swatch }}
                      />
                      <span className="font-display font-bold text-xs leading-snug">
                        {mix.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* REQUIRED INPUT 3: Hoop / Drop Size */}
            <div className="space-y-3">
              <label className="block font-display font-extrabold uppercase text-xs sm:text-sm tracking-[0.14em] text-[#00FF9D]">
                3. Hoop / Drop Size * <span className="text-[#E9D5FF]/70 font-normal normal-case tracking-normal">(Required)</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SIZE_OPTIONS.map((sz) => {
                  const active = size === sz.id;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSize(sz.id);
                        setError('');
                      }}
                      className={`min-h-[68px] p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        active
                          ? 'bg-gradient-to-r from-[#00D4FF] to-[#00FF9D] border-white text-[#070312] shadow-[0_0_24px_rgba(0,255,157,0.45)]'
                          : 'bg-white/5 border-[#7B2FFF]/45 text-[#E9D5FF] hover:border-[#00FF9D]'
                      }`}
                    >
                      <div>
                        <span className="font-display font-black uppercase text-sm block">
                          {sz.id}
                        </span>
                        <span
                          className={`text-xs ${
                            active ? 'text-[#070312]/85 font-semibold' : 'text-[#E9D5FF]/75'
                          }`}
                        >
                          {sz.dims}
                        </span>
                      </div>
                      <span
                        className={`font-display font-black text-sm tabular-nums shrink-0 ${
                          active ? 'text-[#070312]' : 'text-[#FFD166]'
                        }`}
                      >
                        {sz.priceLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* OPTIONAL: Notes Box (Never Required) */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <label
                htmlFor="custom-notes"
                className="block font-display font-extrabold uppercase text-xs tracking-[0.14em] text-[#E9D5FF]"
              >
                Notes (Optional)
              </label>
              <textarea
                id="custom-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional: tell Tamra about charms (moon, star, tree of life), feather style, extra colours, or any gift message..."
                className="cosmic-input min-h-[100px] resize-y leading-relaxed"
              />
            </div>

            {/* Optional Date / Contact Quick Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="custom-budget"
                  className="block font-display font-bold uppercase text-[11px] tracking-wider text-[#FFD166]"
                >
                  Needed By Date (Optional)
                </label>
                <input
                  id="custom-budget"
                  type="text"
                  value={budgetOrDate}
                  onChange={(e) => setBudgetOrDate(e.target.value)}
                  placeholder="e.g. Gift for 20 Oct"
                  className="cosmic-input text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="custom-name"
                  className="block font-display font-bold uppercase text-[11px] tracking-wider text-[#E9D5FF]/85"
                >
                  Your Name (Optional)
                </label>
                <input
                  id="custom-name"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name"
                  className="cosmic-input text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="custom-email"
                  className="block font-display font-bold uppercase text-[11px] tracking-wider text-[#E9D5FF]/85"
                >
                  Your Email (Optional)
                </label>
                <input
                  id="custom-email"
                  type="email"
                  autoComplete="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="cosmic-input text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="custom-phone"
                  className="block font-display font-bold uppercase text-[11px] tracking-wider text-[#E9D5FF]/85"
                >
                  Phone (Optional)
                </label>
                <input
                  id="custom-phone"
                  type="tel"
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Optional phone"
                  className="cosmic-input text-sm"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-[#FF2E9A]/20 border border-[#FF2E9A] px-4 py-3 text-sm text-white font-medium">
                {error}
              </div>
            )}

            {addedBanner && (
              <div className="rounded-2xl bg-[#00FF9D]/15 border border-[#00FF9D] px-4 py-3 text-sm text-[#7CF2C0] font-bold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#00FF9D]" />
                Your custom {pieceType} has been added to your cart!
              </div>
            )}

            {/* Live Custom Spec Summary */}
            <div className="rounded-2xl bg-white/5 border border-[#00D4FF]/35 px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="text-[#E9D5FF]">
                <span className="text-[#00FF9D] font-display font-bold uppercase tracking-wider mr-2">
                  Selected Spec:
                </span>
                <strong className="text-white">
                  Custom {pieceType || 'Piece'}
                </strong>
                <span aria-hidden="true" className="mx-1.5 text-white/40">
                  ·
                </span>
                <span className="text-[#00D4FF] font-semibold">
                  {selectedSizeInfo.id} ({selectedSizeInfo.dims})
                </span>
                {selectedColourMix && (
                  <>
                    <span aria-hidden="true" className="mx-1.5 text-white/40">
                      ·
                    </span>
                    <span className="text-[#FF6FB5] font-semibold">
                      {selectedColourMix}
                    </span>
                  </>
                )}
              </div>
              <span className="text-xs sm:text-sm font-display font-black uppercase tracking-wider text-[#FFD166] tabular-nums">
                AU${currentPrice} · 5–10 Business Days
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => handleAction(true)}
                className="flex-1 min-h-[52px] py-3 px-6 rounded-full bg-[#FFC439] hover:bg-[#FFD166] active:scale-[0.99] text-[#003087] font-display font-black text-sm sm:text-base tracking-tight shadow-[0_0_24px_rgba(255,196,57,0.45)] flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Order &amp; Pay With</span>
                <span className="font-black tracking-tighter">
                  Pay<span className="text-[#0070BA]">Pal</span>
                </span>
                <span className="font-mono text-xs sm:text-sm ml-1 tabular-nums">
                  (AU${currentPrice})
                </span>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleAction(false)}
                className="btn-neon-outline sm:w-auto text-sm px-6"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                Add to Cart
              </button>
            </div>

            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#E9D5FF]/80">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FFD166]" />
                Want to check a colour or send a photo of your room first?
              </span>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center gap-1.5 text-[#00D4FF] hover:text-[#FF6FB5] font-display font-bold uppercase tracking-wider cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                Email Tamra Directly
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
