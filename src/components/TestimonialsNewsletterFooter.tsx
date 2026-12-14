import React, { useState } from 'react';
import {
  Star,
  Sparkles,
  MessageSquareHeart,
  CheckCircle2,
  Lock,
  Wand2,
  Truck,
  RotateCcw,
  FileText,
  ShieldAlert,
} from 'lucide-react';
import { submitSubscriber } from '../utils/storeApi';
import { PERTH_TRUST_BANNER, TESTIMONIALS } from '../data/defaults';
import { BrandLogo } from './BrandLogo';
import type {
  PageView,
  PolicyModalType,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

interface TestimonialsNewsletterFooterProps {
  settings: StoreSettings;
  showHomeExtras?: boolean;
  onNavigate: (
    page: PageView,
    opts?: { category?: ShopCategoryFilter; scrollToShop?: boolean },
  ) => void;
  onOpenPolicy: (policy: PolicyModalType) => void;
  onOpenContactModal: (tab?: 'contact' | 'custom') => void;
  onOpenAdmin: () => void;
}

export const TestimonialsNewsletterFooter: React.FC<
  TestimonialsNewsletterFooterProps
> = ({
  settings,
  showHomeExtras = true,
  onNavigate,
  onOpenPolicy,
  onOpenContactModal,
  onOpenAdmin,
}) => {
  const [subEmail, setSubEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subMessage, setSubMessage] = useState('');
  const [subError, setSubError] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubError('');
    setSubMessage('');
    const cleaned = subEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@') || !cleaned.includes('.')) {
      setSubError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await submitSubscriber(cleaned);
      setSubMessage('Welcome to The Dream Club! You are officially on the VIP list.');
      setSubEmail('');
    } catch {
      setSubError('Could not subscribe right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {showHomeExtras && (
        <>
          {/* Customer Reviews & Testimonials */}
          <section className="relative py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
                <span className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#FFD166]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF2E9A]" />
                  Verified Australian Customer Reviews
                </span>
                <h2 className="font-display font-black uppercase text-3xl sm:text-5xl heading-cosmic">
                  WHAT DREAMERS ARE SAYING
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {TESTIMONIALS.map((item) => {
                  const borderGlow =
                    item.accent === 'pink'
                      ? 'border-[#FF2E9A]/60'
                      : item.accent === 'blue'
                        ? 'border-[#00D4FF]/60'
                        : 'border-[#00FF9D]/60';
                  const tagColor =
                    item.accent === 'pink'
                      ? 'text-[#FF6FB5]'
                      : item.accent === 'blue'
                        ? 'text-[#00D4FF]'
                        : 'text-[#00FF9D]';

                  return (
                    <div
                      key={item.id}
                      className={`cosmic-card p-6 sm:p-7 flex flex-col justify-between gap-5 ${borderGlow}`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-center gap-1 text-[#FFD166]">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className="w-4 h-4 sm:w-5 sm:h-5 fill-[#FFD166]"
                            />
                          ))}
                        </div>
                        <p className="text-white/95 text-sm sm:text-base leading-relaxed">
                          &ldquo;{item.quote}&rdquo;
                        </p>
                      </div>

                      <div className="pt-4 border-t border-white/10">
                        <p className="font-display font-extrabold text-white text-base">
                          {item.name}
                        </p>
                        <p className={`text-xs font-bold uppercase tracking-wider ${tagColor}`}>
                          {item.piece} · {item.location}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Newsletter — "Join The Dream Club" */}
          <section className="relative py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto rounded-[32px] p-[2px] bg-gradient-to-r from-[#FF2E9A] via-[#00D4FF] to-[#00FF9D]">
              <div className="rounded-[30px] bg-[#0B0420]/95 px-6 py-10 sm:p-12 text-center space-y-5">
                <div className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#7CF2C0]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FFD166]" />
                  VIP Drops &amp; One-of-a-Kind Releases
                </div>

                <h2 className="font-display font-black uppercase text-3xl sm:text-5xl heading-cosmic">
                  JOIN THE DREAM CLUB
                </h2>

                <p className="text-[#E9D5FF] text-sm sm:text-base max-w-xl mx-auto">
                  Hear first when Tamra finishes new K9 crystal suncatchers, triple-hoop
                  dreamcatchers, and custom order spots in Perth.
                </p>

                <form
                  onSubmit={handleSubscribe}
                  className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto"
                >
                  <input
                    type="email"
                    required
                    value={subEmail}
                    onChange={(e) => setSubEmail(e.target.value)}
                    placeholder="Enter your email address..."
                    aria-label="Email address for The Dream Club"
                    className="cosmic-input flex-1 rounded-full px-6"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-neon-green px-8 shrink-0 text-sm disabled:opacity-60"
                  >
                    {submitting ? 'Joining...' : 'Subscribe'}
                  </button>
                </form>

                {subError && <p className="text-sm text-[#FF6FB5] font-semibold">{subError}</p>}
                {subMessage && (
                  <p className="text-sm text-[#00FF9D] font-bold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    {subMessage}
                  </p>
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Footer — Full Navigation, Australian Compliance Policies & Interactive Contact */}
      <footer className="relative mt-10 border-t border-[#FF2E9A]/35 bg-[#05020E]/95">
        <div className="h-[3px] w-full bg-neon-tri" />

        {/* Perth Shipping & Trust Bar */}
        <div className="bg-[#0B0420] border-b border-white/10 py-3 px-4 text-center">
          <p className="text-xs sm:text-sm font-display font-bold tracking-wide text-[#7CF2C0]">
            {PERTH_TRUST_BANNER}
          </p>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Column 1: Brand + PayPal Trust */}
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => onNavigate('home', { category: 'all' })}
                className="flex items-center gap-4 text-left cursor-pointer"
              >
                <BrandLogo logoUrl={settings.logoUrl} size="small" />
                <div>
                  <h3 className="font-display font-black uppercase text-lg heading-cosmic leading-tight">
                    Tam&apos;s Dream World
                  </h3>
                  <p className="text-xs text-[#7CF2C0] uppercase tracking-widest font-semibold mt-0.5">
                    {settings.domain || 'tamsdreamworld.com'}
                  </p>
                </div>
              </button>
              <p className="text-sm text-[#E9D5FF]/85 leading-relaxed">
                Handmade dreamcatchers, K9 crystal suncatchers, and macrame wall hangings
                crafted by Tamra in Perth, Western Australia.
              </p>
              <div className="inline-flex items-center gap-2 rounded-xl bg-white/5 border border-[#00D4FF]/40 px-3 py-2">
                <span className="px-2 py-0.5 rounded bg-[#FFC439] text-[#003087] font-black text-xs tracking-tight">
                  PayPal
                </span>
                <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#7CF2C0]">
                  AU$ PayPal &amp; Card Checkout
                </span>
              </div>
            </div>

            {/* Column 2: Shop Links */}
            <div className="space-y-3">
              <h4 className="font-display font-extrabold uppercase tracking-wider text-sm text-[#00D4FF]">
                Shop Collection
              </h4>
              <ul className="space-y-2.5 text-sm text-[#E9D5FF]">
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('home', { category: 'all', scrollToShop: true })
                    }
                    className="hover:text-[#FF6FB5] transition-colors cursor-pointer"
                  >
                    All Products
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('home', { category: 'dream_catcher', scrollToShop: true })
                    }
                    className="hover:text-[#00FF9D] transition-colors cursor-pointer"
                  >
                    Dream Catchers
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('home', { category: 'sun_catcher', scrollToShop: true })
                    }
                    className="hover:text-[#00D4FF] transition-colors cursor-pointer"
                  >
                    Sun Catchers
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('home', { category: 'crystal_gem', scrollToShop: true })
                    }
                    className="hover:text-[#C084FC] transition-colors cursor-pointer"
                  >
                    Crystal &amp; Gem Pieces
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('about')}
                    className="hover:text-[#FFD166] transition-colors cursor-pointer"
                  >
                    About Tamra
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Policies & Australian Compliance */}
            <div className="space-y-3">
              <h4 className="font-display font-extrabold uppercase tracking-wider text-sm text-[#FF6FB5]">
                Policies &amp; Care
              </h4>
              <ul className="space-y-2.5 text-sm text-[#E9D5FF]">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('shipping')}
                    className="inline-flex items-center gap-2 hover:text-[#00FF9D] transition-colors cursor-pointer text-left"
                  >
                    <Truck className="w-3.5 h-3.5 text-[#00FF9D] shrink-0" />
                    Shipping &amp; Delivery Info
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('returns')}
                    className="inline-flex items-center gap-2 hover:text-[#00D4FF] transition-colors cursor-pointer text-left"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#00D4FF] shrink-0" />
                    Returns &amp; Refunds Policy (ACL)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('privacy')}
                    className="inline-flex items-center gap-2 hover:text-[#FF6FB5] transition-colors cursor-pointer text-left"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#FF6FB5] shrink-0" />
                    Privacy Policy &amp; Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('safety')}
                    className="inline-flex items-center gap-2 hover:text-[#FFD166] transition-colors cursor-pointer text-left"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-[#FFD166] shrink-0" />
                    Safety &amp; Care Notice
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4: Interactive Custom Order & Contact Form Triggers */}
            <div className="space-y-4">
              <h4 className="font-display font-extrabold uppercase tracking-wider text-sm text-[#00FF9D]">
                Custom Orders &amp; Contact
              </h4>
              <p className="text-xs sm:text-sm text-[#E9D5FF]/85 leading-relaxed">
                Want custom colours or have a question about a piece? Message Tamra directly
                from our studio form.
              </p>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onOpenContactModal('contact')}
                  className="btn-neon-blue w-full !min-h-[44px] text-xs"
                >
                  <MessageSquareHeart className="w-4 h-4 shrink-0" />
                  Contact &amp; Message Tamra
                </button>
                <button
                  type="button"
                  onClick={() => onOpenContactModal('custom')}
                  className="btn-neon-outline w-full !min-h-[44px] text-xs border-[#FF6FB5]/65 text-[#FF6FB5]"
                >
                  <Wand2 className="w-4 h-4 shrink-0" />
                  Quick Custom Order Request
                </button>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-1.5 pt-1 text-xs text-[#FFD166]/80 hover:text-[#FFD166] transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Tam&apos;s Admin Panel
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#E9D5FF]/70">
            <p>
              &copy; {new Date().getFullYear()} Tam&apos;s Dream World (
              {settings.domain || 'tamsdreamworld.com'}). All rights reserved.
            </p>
            <p className="text-[#7CF2C0] text-center sm:text-right">
              Decorative wall &amp; window hangings only — not toys. Handmade in Perth, WA.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
};
