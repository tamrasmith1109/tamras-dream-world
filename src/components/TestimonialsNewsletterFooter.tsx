import React, { useState } from 'react';
import {
  Star,
  Sparkles,
  Mail,
  CheckCircle2,
  Instagram,
  Heart,
  Lock,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { TESTIMONIALS } from '../data/defaults';
import { BrandLogo } from './BrandLogo';
import type { ProductCategory, StoreSettings } from '../types';

interface TestimonialsNewsletterFooterProps {
  settings: StoreSettings;
  onSelectCategory: (cat: 'all' | ProductCategory) => void;
  onOpenAdmin: () => void;
}

export const TestimonialsNewsletterFooter: React.FC<
  TestimonialsNewsletterFooterProps
> = ({ settings, onSelectCategory, onOpenAdmin }) => {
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
    const subId = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      await setDoc(doc(db, 'subscribers', subId), {
        email: cleaned.slice(0, 160),
        createdAt: serverTimestamp(),
      });
      setSubMessage('Welcome to The Dream Club! You are officially on the VIP list.');
      setSubEmail('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `subscribers/${subId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const tamEmail = settings.tamEmail?.trim() || '';

  return (
    <>
      {/* 10. Testimonials — 3 Glowing Cosmic Cards with Stars */}
      <section className="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#7B2FFF]/25 border border-[#00D4FF]/55 text-[#FFD166] text-xs font-display font-extrabold uppercase tracking-[0.2em]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF2E9A]" />
              Dreamer Love
              <Sparkles className="w-3.5 h-3.5 text-[#00FF9D]" />
            </span>
            <h2 className="font-display font-black uppercase text-4xl sm:text-5xl heading-cosmic">
              WHAT DREAMERS ARE SAYING
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {TESTIMONIALS.map((item) => {
              const borderGlow =
                item.accent === 'pink'
                  ? 'border-[#FF2E9A]/65 shadow-[0_0_32px_rgba(255,46,154,0.28)]'
                  : item.accent === 'blue'
                    ? 'border-[#00D4FF]/65 shadow-[0_0_32px_rgba(0,212,255,0.28)]'
                    : 'border-[#00FF9D]/65 shadow-[0_0_32px_rgba(0,255,157,0.25)]';
              const tagColor =
                item.accent === 'pink'
                  ? 'text-[#FF6FB5]'
                  : item.accent === 'blue'
                    ? 'text-[#00D4FF]'
                    : 'text-[#00FF9D]';

              return (
                <div
                  key={item.id}
                  className={`cosmic-card p-7 flex flex-col justify-between gap-5 ${borderGlow}`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-1 text-[#FFD166]">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="w-5 h-5 fill-[#FFD166] drop-shadow-[0_0_8px_rgba(255,209,102,0.7)]"
                        />
                      ))}
                    </div>
                    <p className="text-white/95 text-base leading-relaxed">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10">
                    <p className="font-display font-extrabold text-white text-base">
                      {item.name}
                    </p>
                    <p className={`text-xs font-bold uppercase tracking-wider ${tagColor}`}>
                      {item.piece} • {item.location}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. Newsletter — "Join The Dream Club" */}
      <section className="relative py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto rounded-[32px] p-[2px] bg-gradient-to-r from-[#FF2E9A] via-[#00D4FF] to-[#00FF9D] shadow-[0_0_55px_rgba(0,212,255,0.28),0_0_45px_rgba(255,46,154,0.28)]">
          <div className="rounded-[30px] bg-[#0B0420]/95 backdrop-blur-xl px-6 py-10 sm:p-12 text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00FF9D]/15 border border-[#00FF9D]/60 text-[#7CF2C0] text-xs font-display font-extrabold uppercase tracking-[0.2em]">
              <Sparkles className="w-3.5 h-3.5 text-[#FFD166]" />
              VIP Drops &amp; New Pieces
            </div>

            <h2 className="font-display font-black uppercase text-3xl sm:text-5xl heading-cosmic">
              JOIN THE DREAM CLUB
            </h2>

            <p className="text-[#E9D5FF] text-sm sm:text-base max-w-xl mx-auto">
              Be the first to see brand-new handmade sun catchers, limited neon dream
              catchers, and custom order slots before they sell out.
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

      {/* 12. Footer — Small Logo, Brand, Shop, Help, Follow, Tam's Email, Copyright */}
      <footer className="relative mt-10 border-t border-[#FF2E9A]/35 bg-[#05020E]/95 backdrop-blur-xl">
        <div className="h-[3px] w-full bg-neon-tri" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Brand + Small Logo */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <BrandLogo logoUrl={settings.logoUrl} size="small" />
                <div>
                  <h3 className="font-display font-black uppercase text-lg heading-cosmic leading-tight">
                    Tamra&apos;s Dream World
                  </h3>
                  <p className="text-xs text-[#7CF2C0] uppercase tracking-widest font-semibold mt-0.5">
                    {settings.domain || 'tamsdreamworld.com'}
                  </p>
                </div>
              </div>
              <p className="text-sm text-[#E9D5FF]/85 leading-relaxed">
                Handmade cosmic sun catchers, dream catchers, and custom statement pieces
                crafted with love and shipped worldwide.
              </p>
            </div>

            {/* Shop Links */}
            <div className="space-y-3">
              <h4 className="font-display font-extrabold uppercase tracking-wider text-sm text-[#00D4FF]">
                Shop
              </h4>
              <ul className="space-y-2.5 text-sm text-[#E9D5FF]">
                <li>
                  <a
                    href="#shop"
                    onClick={() => onSelectCategory('all')}
                    className="hover:text-[#FF6FB5] transition-colors"
                  >
                    All Creations
                  </a>
                </li>
                <li>
                  <a
                    href="#shop"
                    onClick={() => onSelectCategory('sun_catcher')}
                    className="hover:text-[#00D4FF] transition-colors"
                  >
                    Sun Catchers
                  </a>
                </li>
                <li>
                  <a
                    href="#shop"
                    onClick={() => onSelectCategory('dream_catcher')}
                    className="hover:text-[#00FF9D] transition-colors"
                  >
                    Dream Catchers
                  </a>
                </li>
                <li>
                  <a href="#custom-orders" className="hover:text-[#FFD166] transition-colors">
                    Custom Orders
                  </a>
                </li>
              </ul>
            </div>

            {/* Help Links */}
            <div className="space-y-3">
              <h4 className="font-display font-extrabold uppercase tracking-wider text-sm text-[#FF6FB5]">
                Help &amp; Info
              </h4>
              <ul className="space-y-2.5 text-sm text-[#E9D5FF]">
                <li>
                  <a href="#about" className="hover:text-[#FFD166] transition-colors">
                    About Tamra
                  </a>
                </li>
                <li>
                  <a href="#contact" className="hover:text-[#00D4FF] transition-colors">
                    Message Tam
                  </a>
                </li>
                <li>
                  <a href="#custom-orders" className="hover:text-[#00FF9D] transition-colors">
                    How Custom Orders Work
                  </a>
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

            {/* Follow & Direct Tam Email */}
            <div className="space-y-4">
              <h4 className="font-display font-extrabold uppercase tracking-wider text-sm text-[#00FF9D]">
                Follow &amp; Connect
              </h4>
              <div className="space-y-2.5 text-sm text-[#E9D5FF]">
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#FF6FB5] shrink-0 mt-1" />
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-[#E9D5FF]/65">
                      Email Tam
                    </span>
                    {tamEmail ? (
                      <a
                        href={`mailto:${tamEmail}`}
                        className="text-[#00D4FF] hover:text-[#00FF9D] font-semibold break-all transition-colors"
                      >
                        {tamEmail}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenAdmin}
                        className="text-[#FFD166] hover:underline text-left cursor-pointer"
                      >
                        Add Tam&apos;s email in Admin Settings
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <a
                    href="#contact"
                    aria-label="Follow Tamra's Dream World"
                    className="icon-btn-neon w-10 h-10"
                  >
                    <Instagram className="w-4 h-4 text-[#FF6FB5]" />
                  </a>
                  <a
                    href="#custom-orders"
                    aria-label="Handmade with love"
                    className="icon-btn-neon w-10 h-10"
                  >
                    <Heart className="w-4 h-4 text-[#00FF9D]" />
                  </a>
                  {tamEmail && (
                    <a
                      href={`mailto:${tamEmail}`}
                      aria-label="Email Tamra"
                      className="icon-btn-neon w-10 h-10"
                    >
                      <Mail className="w-4 h-4 text-[#00D4FF]" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#E9D5FF]/70">
            <p>
              &copy; {new Date().getFullYear()} Tamra&apos;s Dream World (
              {settings.domain || 'tamsdreamworld.com'}). All rights reserved.
            </p>
            <p className="text-[#7CF2C0]">
              Handmade With Love • Dreamy Gifts For Her • Ships Worldwide
            </p>
          </div>
        </div>
      </footer>
    </>
  );
};
