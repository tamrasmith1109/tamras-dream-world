import React, { useState } from 'react';
import {
  Star,
  Sparkles,
  Mail,
  CheckCircle2,
  Heart,
  Lock,
  Wand2,
} from 'lucide-react';
import { submitSubscriber } from '../utils/storeApi';
import { TESTIMONIALS } from '../data/defaults';
import { SEO_GUIDES } from '../data/guidesData';
import { SEO_COLLECTIONS } from '../data/seoCollections';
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
    opts?: {
      category?: ShopCategoryFilter;
      scrollToShop?: boolean;
      collectionSlug?: string;
      guideSlug?: string;
    },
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
      setSubMessage("You're in! Welcome to Tam's Dream World inner circle.");
      setSubEmail('');
    } catch {
      setSubError('Unable to subscribe right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {showHomeExtras && (
        <>
          {/* Testimonials — 3 Glowing Cosmic Cards with Stars */}
          <section className="relative py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
                <span className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#FFD166]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF2E9A]" />
                  Dreamer Love
                </span>
                <h2 className="font-display font-black uppercase text-3xl sm:text-5xl heading-cosmic">
                  WHAT DREAMERS ARE SAYING
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {TESTIMONIALS.map((t, idx) => (
                  <div
                    key={t.name}
                    className={`cosmic-card p-6 sm:p-7 flex flex-col justify-between space-y-5 ${
                      idx === 0
                        ? 'border-[#FF2E9A]/55'
                        : idx === 1
                          ? 'border-[#00D4FF]/55'
                          : 'border-[#00FF9D]/55'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className="w-4 h-4 fill-[#FFD166] text-[#FFD166] drop-shadow-[0_0_6px_rgba(255,209,102,0.7)]"
                          />
                        ))}
                      </div>
                      <p className="text-[#E9D5FF] text-sm sm:text-base leading-relaxed">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                    </div>
                    <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-display font-extrabold text-white text-sm">
                          {t.name}
                        </p>
                        <p className="text-xs text-[#7CF2C0]">{t.location}</p>
                      </div>
                      <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF]">
                        {t.piece}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Newsletter — Neon Cosmic Banner */}
          <section className="relative py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto rounded-[32px] p-[2px] bg-gradient-to-r from-[#FF2E9A] via-[#7B2FFF] via-[#00D4FF] to-[#00FF9D] shadow-[0_0_45px_rgba(0,212,255,0.28)]">
              <div className="rounded-[30px] bg-[#0B0420]/95 px-6 py-10 sm:p-12 text-center space-y-5">
                <div className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#7CF2C0]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FFD166]" />
                  VIP Drops &amp; New Pieces
                </div>

                <h2 className="font-display font-black uppercase text-3xl sm:text-5xl heading-cosmic">
                  JOIN TAM&apos;S DREAM WORLD
                </h2>

                <p className="text-[#E9D5FF] text-sm sm:text-base max-w-xl mx-auto">
                  Be the first to see brand-new handmade sun catchers, limited neon dream
                  catchers, and custom order slots before they sell out.
                </p>

                <form
                  onSubmit={handleSubscribe}
                  className="max-w-lg mx-auto flex flex-col sm:flex-row gap-3 pt-2"
                >
                  <input
                    type="email"
                    required
                    value={subEmail}
                    onChange={(e) => setSubEmail(e.target.value)}
                    placeholder="Enter your email address..."
                    aria-label="Email address for newsletter"
                    className="cosmic-input flex-1"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-neon-primary text-sm px-7 shrink-0 disabled:opacity-60"
                  >
                    {submitting ? 'Joining...' : 'Join Now'}
                  </button>
                </form>

                {subError && <p className="text-xs text-[#FF6FB5]">{subError}</p>}
                {subMessage && (
                  <p className="inline-flex items-center gap-2 text-sm text-[#00FF9D] font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    {subMessage}
                  </p>
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Footer — Original 4-Column Cosmic Layout with Australian Compliance Policies */}
      <footer className="relative mt-10 border-t border-[#FF2E9A]/35 bg-[#05020E]/95">
        <div className="h-[3px] w-full bg-neon-tri" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Brand + Small Logo */}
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
                Handmade crystal sun catchers, dream catchers, and macrame wall hangings
                by Tamra in Perth, Western Australia. 1–3 business day dispatch · Free tracked
                AU shipping over AU$80.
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

            {/* Shop Links */}
            <div className="space-y-3">
              <h4 className="font-display font-extrabold uppercase tracking-wider text-sm text-[#00D4FF]">
                Shop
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
                    All Creations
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
                    onClick={() => onNavigate('custom')}
                    className="hover:text-[#FFD166] transition-colors cursor-pointer"
                  >
                    Custom Orders
                  </button>
                </li>
              </ul>
            </div>

            {/* Studio & Policies */}
            <div className="space-y-3">
              <h4 className="font-display font-extrabold uppercase tracking-wider text-sm text-[#FF6FB5]">
                Studio &amp; Policies
              </h4>
              <ul className="space-y-2.5 text-sm text-[#E9D5FF]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('about')}
                    className="hover:text-[#FFD166] transition-colors cursor-pointer"
                  >
                    About Tamra
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('shipping')}
                    className="hover:text-[#00D4FF] transition-colors cursor-pointer"
                  >
                    Shipping &amp; Delivery
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('returns')}
                    className="hover:text-[#00FF9D] transition-colors cursor-pointer"
                  >
                    Returns &amp; Refunds (ACL)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('privacy')}
                    className="hover:text-[#FF6FB5] transition-colors cursor-pointer"
                  >
                    Privacy &amp; Terms
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('safety')}
                    className="hover:text-[#FFD166] transition-colors cursor-pointer"
                  >
                    Safety &amp; Care Notice
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="inline-flex items-center gap-1.5 text-[#FFD166]/85 hover:text-[#FFD166] transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Admin Panel
                  </button>
                </li>
              </ul>
            </div>

            {/* Connect With Tam */}
            <div className="space-y-4">
              <h4 className="font-display font-extrabold uppercase tracking-wider text-sm text-[#00FF9D]">
                Connect With Tam
              </h4>
              <div className="space-y-2.5 text-sm text-[#E9D5FF]">
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#FF6FB5] shrink-0 mt-1" />
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-[#E9D5FF]/65">
                      Direct Studio Inquiry
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenContactModal('contact')}
                      className="text-[#00D4FF] hover:text-[#00FF9D] font-semibold text-left cursor-pointer transition-colors"
                    >
                      Message Tamra / Custom Request
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenContactModal('contact')}
                    aria-label="Message Tamra"
                    className="icon-btn-neon w-10 h-10"
                  >
                    <Mail className="w-4 h-4 text-[#00D4FF]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenContactModal('custom')}
                    aria-label="Quick Custom Order"
                    className="icon-btn-neon w-10 h-10"
                  >
                    <Wand2 className="w-4 h-4 text-[#FF6FB5]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('about')}
                    aria-label="About Tamra"
                    className="icon-btn-neon w-10 h-10"
                  >
                    <Heart className="w-4 h-4 text-[#00FF9D]" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Tools & Perth Decor Guides */}
          <nav
            aria-label="Interactive tools and Perth decor guides"
            className="mt-10 pt-5 border-t border-white/10 space-y-3"
          >
            <div>
              <p className="text-[11px] font-display font-bold uppercase tracking-[0.18em] text-[#FF6FB5]/90 mb-2">
                Interactive Tools &amp; Decor Guides
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#E9D5FF]/85">
                <a
                  href="/visualizer"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('visualizer');
                  }}
                  className="hover:text-[#00D4FF] transition-colors font-semibold"
                >
                  Room Wall Visualizer
                </a>
                <a
                  href="/meanings"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('meanings');
                  }}
                  className="hover:text-[#00D4FF] transition-colors font-semibold"
                >
                  Crystal &amp; Colour Meanings
                </a>
                <a
                  href="/hint"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('hint');
                  }}
                  className="hover:text-[#00D4FF] transition-colors font-semibold"
                >
                  Drop a Gift Hint
                </a>
                <a
                  href="/guides"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('guides');
                  }}
                  className="hover:text-[#00D4FF] transition-colors font-semibold"
                >
                  All Perth Guides
                </a>
                {SEO_GUIDES.map((guide) => (
                  <a
                    key={guide.slug}
                    href={`/guides/${guide.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('guide_article', { guideSlug: guide.slug });
                    }}
                    className="hover:text-[#7CF2C0] transition-colors text-[#E9D5FF]/70"
                  >
                    {guide.shortTitle}
                  </a>
                ))}
              </div>
            </div>
          </nav>

          {/* Subtle Crawlable Gift & Decor Collection Links */}
          <nav
            aria-label="Gift and decor collections"
            className="mt-5 pt-5 border-t border-white/10"
          >
            <p className="text-[11px] font-display font-bold uppercase tracking-[0.18em] text-[#7CF2C0]/80 mb-2.5">
              Popular Perth Gift &amp; Decor Collections
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#E9D5FF]/75">
              {SEO_COLLECTIONS.map((col) => (
                <a
                  key={col.slug}
                  href={`/${col.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('collection', { collectionSlug: col.slug });
                  }}
                  className="hover:text-[#00D4FF] transition-colors"
                >
                  {col.navLabel}
                </a>
              ))}
            </div>
          </nav>

          <div className="mt-6 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#E9D5FF]/70">
            <p>
              &copy; {new Date().getFullYear()} Tam&apos;s Dream World (
              {settings.domain || 'tamsdreamworld.com'}). All rights reserved.
            </p>
            <p className="text-[#7CF2C0]">
              Handmade by Tamra · Dispatches from Perth, WA · Tracked AU Shipping (Free over AU$80)
            </p>
          </div>
        </div>
      </footer>
    </>
  );
};
