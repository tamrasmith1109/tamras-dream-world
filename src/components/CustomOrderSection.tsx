import React, { useState } from 'react';
import { Wand2, Sparkles, ShoppingBag, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { CustomSpec } from '../types';

interface CustomOrderSectionProps {
  onAddCustomToCart: (spec: CustomSpec, openCheckoutImmediately: boolean) => void;
}

const COLOUR_SUGGESTIONS = [
  'Hot Pink',
  'Electric Blue',
  'Neon Green',
  'Cosmic Purple',
  'Gold',
  'Pastel Rainbow',
  'Turquoise',
  'Black & Neon',
];

export const CustomOrderSection: React.FC<CustomOrderSectionProps> = ({
  onAddCustomToCart,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [pieceType, setPieceType] = useState<'Sun Catcher' | 'Dream Catcher'>(
    'Dream Catcher',
  );
  const [coloursWanted, setColoursWanted] = useState('');
  const [size, setSize] = useState<'Small' | 'Medium' | 'Large'>('Medium');
  const [budgetOrDate, setBudgetOrDate] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [addedBanner, setAddedBanner] = useState(false);

  const toggleColourChip = (colour: string) => {
    const current = coloursWanted
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (current.includes(colour)) {
      setColoursWanted(current.filter((c) => c !== colour).join(', '));
    } else {
      setColoursWanted([...current, colour].join(', '));
    }
  };

  const handleAction = (openCheckoutImmediately: boolean) => {
    setError('');
    if (!coloursWanted.trim()) {
      setError('Please tell Tamra what colours you would love.');
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setError(
        'Please describe your dream piece in the description box (at least a sentence so Tam knows your vision!).',
      );
      return;
    }

    onAddCustomToCart(
      {
        pieceType,
        coloursWanted: coloursWanted.trim(),
        size,
        budgetOrDate: budgetOrDate.trim(),
        description: description.trim(),
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
      },
      openCheckoutImmediately,
    );

    setAddedBanner(true);
    setTimeout(() => setAddedBanner(false), 4000);
  };

  return (
    <section
      id="custom-orders"
      className="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-5xl mx-auto">
        {/* Heading */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00FF9D]/15 border border-[#00FF9D]/65 text-[#00FF9D] text-xs font-display font-extrabold uppercase tracking-[0.2em]">
            <Wand2 className="w-3.5 h-3.5 text-[#FF2E9A]" />
            Bespoke Made-To-Order
            <Sparkles className="w-3.5 h-3.5 text-[#00D4FF]" />
          </div>
          <h2 className="font-display font-black uppercase text-4xl sm:text-5xl lg:text-6xl heading-cosmic">
            CUSTOM DREAM CATCHERS &amp; SUN CATCHERS
          </h2>
          <p className="text-[#E9D5FF] text-base sm:text-lg">
            Tell Tamra your dream colours, crystals, charms, feathers, and vibe. Add your
            custom creation to cart and checkout — Tam will personally reach out to bring
            it to life!
          </p>
        </div>

        {/* Glowing Form Card */}
        <div className="rounded-[30px] p-[2px] bg-gradient-to-r from-[#00D4FF] via-[#FF2E9A] to-[#00FF9D] shadow-[0_0_55px_rgba(255,46,154,0.28),0_0_45px_rgba(0,212,255,0.22)]">
          <div className="rounded-[28px] bg-[#0B041F]/95 backdrop-blur-xl p-6 sm:p-10 space-y-7">
            {/* Step 1: Piece Type & Size */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <label className="block font-display font-extrabold uppercase text-xs tracking-[0.16em] text-[#00D4FF]">
                  1. Choose Piece Type *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {(['Dream Catcher', 'Sun Catcher'] as const).map((type) => {
                    const active = pieceType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setPieceType(type)}
                        className={`min-h-[50px] px-4 py-3 rounded-2xl font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider border transition-all cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#FF2E9A] to-[#7B2FFF] border-white text-white shadow-[0_0_24px_rgba(255,46,154,0.6)]'
                            : 'bg-white/5 border-[#7B2FFF]/45 text-[#E9D5FF] hover:border-[#00D4FF]'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block font-display font-extrabold uppercase text-xs tracking-[0.16em] text-[#00FF9D]">
                  2. Choose Size *
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(['Small', 'Medium', 'Large'] as const).map((sz) => {
                    const active = size === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSize(sz)}
                        className={`min-h-[50px] px-3 py-3 rounded-2xl font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider border transition-all cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#00D4FF] to-[#00FF9D] border-white text-[#070312] shadow-[0_0_24px_rgba(0,255,157,0.55)]'
                            : 'bg-white/5 border-[#7B2FFF]/45 text-[#E9D5FF] hover:border-[#00FF9D]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Step 2: Colours Wanted */}
            <div className="space-y-3">
              <label
                htmlFor="custom-colours"
                className="block font-display font-extrabold uppercase text-xs tracking-[0.16em] text-[#FF6FB5]"
              >
                3. Colours Wanted * (Tap quick vibes or type your own)
              </label>
              <div className="flex flex-wrap gap-2">
                {COLOUR_SUGGESTIONS.map((colour) => {
                  const selected = coloursWanted
                    .split(',')
                    .map((s) => s.trim())
                    .includes(colour);
                  return (
                    <button
                      key={colour}
                      type="button"
                      onClick={() => toggleColourChip(colour)}
                      className={`px-3.5 py-2 rounded-full text-xs font-display font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#FF2E9A] border-white text-white shadow-[0_0_16px_rgba(255,46,154,0.75)]'
                          : 'bg-white/5 border-[#00D4FF]/40 text-[#E9D5FF] hover:border-[#FF6FB5]'
                      }`}
                    >
                      {colour}
                    </button>
                  );
                })}
              </div>
              <input
                id="custom-colours"
                type="text"
                value={coloursWanted}
                onChange={(e) => setColoursWanted(e.target.value)}
                placeholder="e.g. Hot Pink, Electric Blue, Neon Green with gold moon charms"
                className="cosmic-input"
              />
            </div>

            {/* Step 3: Contact + Budget/Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label
                  htmlFor="custom-name"
                  className="block font-display font-bold uppercase text-xs tracking-wider text-[#E9D5FF]"
                >
                  Your Name
                </label>
                <input
                  id="custom-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="cosmic-input"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="custom-email"
                  className="block font-display font-bold uppercase text-xs tracking-wider text-[#E9D5FF]"
                >
                  Your Email
                </label>
                <input
                  id="custom-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="cosmic-input"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="custom-phone"
                  className="block font-display font-bold uppercase text-xs tracking-wider text-[#E9D5FF]"
                >
                  Phone Number
                </label>
                <input
                  id="custom-phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Optional phone or WhatsApp"
                  className="cosmic-input"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="custom-budget"
                  className="block font-display font-bold uppercase text-xs tracking-wider text-[#FFD166]"
                >
                  Budget / Needed By Date
                </label>
                <input
                  id="custom-budget"
                  type="text"
                  value={budgetOrDate}
                  onChange={(e) => setBudgetOrDate(e.target.value)}
                  placeholder="e.g. Gift for 20th Oct / Flexible budget"
                  className="cosmic-input"
                />
              </div>
            </div>

            {/* Step 4: BIG DESCRIPTION BOX */}
            <div className="space-y-2">
              <label
                htmlFor="custom-description"
                className="block font-display font-extrabold uppercase text-xs tracking-[0.16em] text-[#00D4FF]"
              >
                4. Describe Your Custom Dream Piece In Detail *
              </label>
              <textarea
                id="custom-description"
                rows={6}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell Tamra everything! Share the vibe, room style, favourite crystals or feathers, crescent moon vs round hoop, charms, name tags, gift message, or any wild neon ideas you want brought to life..."
                className="cosmic-input min-h-[165px] resize-y leading-relaxed"
              />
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

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <button
                type="button"
                onClick={() => handleAction(false)}
                className="btn-neon-blue flex-1 text-sm sm:text-base"
              >
                <ShoppingBag className="w-5 h-5" />
                Add Custom Piece to Cart
              </button>

              <button
                type="button"
                onClick={() => handleAction(true)}
                className="btn-neon-green flex-1 text-sm sm:text-base"
              >
                Order &amp; Checkout Now
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
