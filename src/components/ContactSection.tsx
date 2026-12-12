import React, { useState } from 'react';
import {
  Mail,
  Send,
  CheckCircle2,
  MessageCircleHeart,
  ArrowLeft,
  Copy,
  Check,
  Wand2,
  ShoppingBag,
} from 'lucide-react';
import { sendTamEmailNotification, submitCustomerMessage } from '../utils/storeApi';
import type { PageView, ProductCategory, StoreSettings } from '../types';

interface ContactSectionProps {
  settings: StoreSettings;
  onNavigate: (
    page: PageView,
    opts?: { category?: 'all' | ProductCategory; scrollToShop?: boolean },
  ) => void;
}

export const ContactSection: React.FC<ContactSectionProps> = ({
  settings,
  onNavigate,
}) => {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentNote, setSentNote] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const tamEmail = settings.tamEmail?.trim() || '';

  const handleCopyEmail = async () => {
    if (!tamEmail) return;
    try {
      await navigator.clipboard.writeText(tamEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      // Clipboard blocked in iframe; fallback silent
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSentNote('');

    if (!senderName.trim() || !senderEmail.trim() || !body.trim()) {
      setError('Please fill in your name, email, and message.');
      return;
    }

    setSubmitting(true);

    try {
      await submitCustomerMessage({
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim(),
        body: body.trim(),
      });
    } catch {
      setSubmitting(false);
      setError('Unable to send message right now. Please try again.');
      return;
    }

    const notifyResult = await sendTamEmailNotification({
      type: 'message',
      toEmail: tamEmail,
      replyTo: senderEmail.trim(),
      subject: `New Message from ${senderName.trim()} — Tam's Dream World`,
      summaryText: [
        `New Customer Message — Tam's Dream World`,
        `-----------------------------------------`,
        `From: ${senderName.trim()}`,
        `Email: ${senderEmail.trim()}`,
        ``,
        `Message:`,
        body.trim(),
      ].join('\n'),
    });

    setSubmitting(false);
    setSentNote(
      notifyResult.delivered
        ? 'Your message was sent straight to Tamra’s inbox!'
        : 'Your message has been delivered to Tamra’s Admin inbox!',
    );
    setSenderName('');
    setSenderEmail('');
    setBody('');
  };

  return (
    <section id="contact" className="relative py-8 sm:py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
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
            <span className="text-[#7CF2C0] font-bold">Email Tam Directly</span>
          </div>
        </div>

        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#FF6FB5]">
            <MessageCircleHeart className="w-3.5 h-3.5 text-[#00FF9D]" />
            Direct To Studio
          </div>
          <h1 className="font-display font-black uppercase text-4xl sm:text-5xl lg:text-6xl heading-cosmic">
            EMAIL TAM DIRECTLY
          </h1>
          <p className="text-[#E9D5FF] text-base sm:text-lg">
            Have a question about shipping, custom colours, wholesale gifts, or a piece
            you fell in love with? Email Tam directly or send a studio message below!
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Direct Email Tam Card */}
          <div className="lg:col-span-5 cosmic-panel p-7 flex flex-col justify-between gap-6 border-[#FF2E9A]/50">
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF2E9A] to-[#00D4FF] flex items-center justify-center shadow-[0_0_24px_rgba(255,46,154,0.55)]">
                <Mail className="w-7 h-7 text-white" />
              </div>
              <h2 className="font-display font-black uppercase text-2xl text-white">
                Email Tam Directly
              </h2>
              <p className="text-sm sm:text-base text-[#E9D5FF] leading-relaxed">
                Prefer to send photos of your room or inspiration pics straight from your
                inbox? Tap below to email Tam directly anytime.
              </p>

              <div className="rounded-2xl bg-white/5 border border-[#00D4FF]/45 p-4 space-y-2">
                <span className="text-[11px] font-display font-bold uppercase tracking-widest text-[#00FF9D] block">
                  Tam&apos;s Studio Email
                </span>
                {tamEmail ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={`mailto:${tamEmail}`}
                      className="text-sm sm:text-base font-bold text-[#00D4FF] hover:text-[#FF6FB5] break-all transition-colors"
                    >
                      {tamEmail}
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      aria-label="Copy Tam's email address"
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-[#7CF2C0] text-xs font-display font-bold uppercase inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#00FF9D]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-[#E9D5FF]">
                    Use the studio message form right here and your note goes straight to
                    Tamra&apos;s inbox.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {tamEmail ? (
                <a
                  href={`mailto:${tamEmail}?subject=${encodeURIComponent(
                    "Hello from Tam's Dream World!",
                  )}`}
                  className="btn-neon-primary w-full text-sm"
                >
                  <Mail className="w-4 h-4" />
                  Open Email App
                </a>
              ) : (
                <div className="text-xs text-[#E9D5FF]/70">
                  Messages sent on the right are always saved in Tam&apos;s Admin Panel.
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('home', { category: 'all', scrollToShop: true })
                  }
                  className="min-h-[44px] py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-display font-bold uppercase text-[#00D4FF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                  Shop All
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('custom')}
                  className="min-h-[44px] py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-display font-bold uppercase text-[#FF6FB5] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5 shrink-0" />
                  Custom Order
                </button>
              </div>
            </div>
          </div>

          {/* Contact Form Card */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 cosmic-panel p-7 sm:p-8 space-y-5 border-[#00D4FF]/50"
          >
            <h2 className="font-display font-black uppercase text-xl text-white">
              Send A Studio Message
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-name"
                  className="block font-display font-bold uppercase text-xs tracking-wider text-[#00D4FF]"
                >
                  Your Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your name"
                  className="cosmic-input"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-email"
                  className="block font-display font-bold uppercase text-xs tracking-wider text-[#FF6FB5]"
                >
                  Your Email *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="cosmic-input"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-message"
                className="block font-display font-bold uppercase text-xs tracking-wider text-[#00FF9D]"
              >
                Your Message *
              </label>
              <textarea
                id="contact-message"
                required
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Ask Tamra anything about sun catchers, dream catchers, gifts, or custom ideas..."
                className="cosmic-input resize-y"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-[#FF2E9A]/20 border border-[#FF2E9A] px-4 py-2.5 text-sm text-white">
                {error}
              </p>
            )}

            {sentNote && (
              <div className="rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D] px-4 py-3 text-sm text-[#7CF2C0] font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#00FF9D] shrink-0" />
                {sentNote}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-neon-green w-full text-sm sm:text-base disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending To Tamra...' : 'Send Message To Tam'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
