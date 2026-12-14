import React, { useEffect, useState } from 'react';
import {
  X,
  Send,
  Wand2,
  CheckCircle2,
  MessageSquareHeart,
  Clock,
  ShoppingCart,
} from 'lucide-react';
import {
  sendTamEmailNotification,
  submitCustomerMessage,
} from '../utils/storeApi';
import { getCustomOrderPrice } from '../data/defaults';
import type { CustomPieceType, CustomSpec, StoreSettings } from '../types';

interface ContactCustomModalProps {
  isOpen: boolean;
  initialTab?: 'contact' | 'custom';
  settings: StoreSettings;
  onClose: () => void;
  onAddCustomToCart: (spec: CustomSpec, openCheckout: boolean) => void;
}

const PIECE_TYPES: CustomPieceType[] = [
  'Sun Catcher',
  'Dream Catcher',
  'Macrame Wall Hanging',
];

const COLOUR_PRESETS = [
  'Pink & Gold',
  'Purple & Lavender',
  'Ocean Blue & Teal',
  'Forest Green & Cream',
  'Rainbow Chakra',
  'White & Neutral Boho',
  'Black & Crimson',
];

const SIZE_OPTIONS: Array<{
  id: 'Small' | 'Medium' | 'Large';
  label: string;
  detail: string;
}> = [
  { id: 'Small', label: 'Small · AU$45', detail: '15–18cm hoop / ~35cm drop' },
  { id: 'Medium', label: 'Medium · AU$55', detail: '20–22cm hoop / ~65cm drop' },
  { id: 'Large', label: 'Large · AU$65', detail: '25cm+ or double hoop / 75cm+' },
];

export const ContactCustomModal: React.FC<ContactCustomModalProps> = ({
  isOpen,
  initialTab = 'contact',
  settings,
  onClose,
  onAddCustomToCart,
}) => {
  const [tab, setTab] = useState<'contact' | 'custom'>(initialTab);

  // Contact form state
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [sending, setSending] = useState(false);
  const [contactError, setContactError] = useState('');
  const [contactSent, setContactSent] = useState(false);

  // Custom order form state
  const [pieceType, setPieceType] = useState<CustomPieceType>('Dream Catcher');
  const [colourMix, setColourMix] = useState('Pink & Gold');
  const [size, setSize] = useState<'Small' | 'Medium' | 'Large'>('Medium');
  const [customNotes, setCustomNotes] = useState('');
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');
  const [customError, setCustomError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setContactError('');
      setCustomError('');
      setContactSent(false);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');
    if (!senderName.trim() || !senderEmail.trim() || !messageBody.trim()) {
      setContactError('Please fill in your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) {
      setContactError('Please enter a valid email address.');
      return;
    }

    setSending(true);
    try {
      await submitCustomerMessage({
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim(),
        body: messageBody.trim(),
      });
      await sendTamEmailNotification({
        type: 'message',
        toEmail: settings.tamEmail?.trim() || '',
        replyTo: senderEmail.trim(),
        subject: `Message from ${senderName.trim()} — Tam's Dream World`,
        summaryText: `From: ${senderName.trim()} (${senderEmail.trim()})\n\n${messageBody.trim()}`,
      });
      setContactSent(true);
      setSenderName('');
      setSenderEmail('');
      setMessageBody('');
    } catch {
      setContactError('Could not send right now. Please try again in a moment.');
    } finally {
      setSending(false);
    }
  };

  const handleCustomSubmit = (openCheckout: boolean) => {
    setCustomError('');
    if (!colourMix.trim()) {
      setCustomError('Please choose or type your desired colour mix.');
      return;
    }
    const spec: CustomSpec = {
      pieceType,
      coloursWanted: colourMix.trim(),
      size,
      budgetOrDate: '5–10 business days handmade in Perth, WA',
      description:
        customNotes.trim() ||
        `Custom ${pieceType} in ${colourMix.trim()} (${size}) handmade by Tamra in Perth, WA.`,
      customerName: customName.trim() || undefined,
      customerEmail: customEmail.trim() || undefined,
    };
    onClose();
    onAddCustomToCart(spec, openCheckout);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-custom-modal-title"
      className="fixed inset-0 z-50 bg-[#04010C]/86 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="cosmic-panel w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col border-[#FF2E9A]/55 shadow-[0_0_55px_rgba(255,46,154,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {tab === 'contact' ? (
              <MessageSquareHeart className="w-5 h-5 text-[#00FF9D] shrink-0" />
            ) : (
              <Wand2 className="w-5 h-5 text-[#FF6FB5] shrink-0" />
            )}
            <h2
              id="contact-custom-modal-title"
              className="font-display font-black uppercase text-lg sm:text-2xl heading-cosmic truncate"
            >
              {tab === 'contact' ? 'Message Tamra' : 'Custom Order Request'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact and custom order form"
            className="icon-btn-neon !w-10 !h-10 shrink-0"
          >
            <X className="w-5 h-5 text-[#FF6FB5]" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-4 sm:px-6 py-3 border-b border-white/10 bg-[#070312]/80 grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setTab('contact')}
            className={`min-h-[42px] rounded-full text-xs font-display font-extrabold uppercase tracking-wider border transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
              tab === 'contact'
                ? 'bg-[#00FF9D]/20 border-[#00FF9D] text-white'
                : 'bg-white/5 border-white/10 text-[#E9D5FF]/80 hover:text-white'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            Ask a Question
          </button>
          <button
            type="button"
            onClick={() => setTab('custom')}
            className={`min-h-[42px] rounded-full text-xs font-display font-extrabold uppercase tracking-wider border transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
              tab === 'custom'
                ? 'bg-[#FF2E9A]/25 border-[#FF2E9A] text-white'
                : 'bg-white/5 border-white/10 text-[#E9D5FF]/80 hover:text-white'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            Custom Order (From AU$45)
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'contact' ? (
            contactSent ? (
              <div className="py-8 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-[#00FF9D] mx-auto" />
                <h3 className="font-display font-black uppercase text-xl text-white">
                  Message Sent to Tamra!
                </h3>
                <p className="text-sm text-[#E9D5FF] max-w-md mx-auto">
                  Thanks for reaching out! Tamra checks messages from her Perth studio daily
                  and will reply straight to your email.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-neon-primary text-xs px-7"
                >
                  Back to Shop
                </button>
              </div>
            ) : (
              <form onSubmit={handleSendMessage} className="space-y-4">
                <p className="text-xs sm:text-sm text-[#E9D5FF]/90">
                  Have a question about dimensions, window sunlight, shipping from Perth, or a
                  gift order? Send Tamra a note below.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="modal-contact-name"
                      className="block text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF]"
                    >
                      Your Name *
                    </label>
                    <input
                      id="modal-contact-name"
                      type="text"
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="First & last name"
                      className="cosmic-input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="modal-contact-email"
                      className="block text-xs font-display font-bold uppercase tracking-wider text-[#FF6FB5]"
                    >
                      Email Address *
                    </label>
                    <input
                      id="modal-contact-email"
                      type="email"
                      required
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="cosmic-input"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="modal-contact-message"
                    className="block text-xs font-display font-bold uppercase tracking-wider text-[#00FF9D]"
                  >
                    Your Message *
                  </label>
                  <textarea
                    id="modal-contact-message"
                    required
                    rows={4}
                    value={messageBody}
                    onChange={(e) => setMessageBody(e.target.value)}
                    placeholder="Ask about a piece, custom colours, gift wrapping, or delivery times..."
                    className="cosmic-input resize-y"
                  />
                </div>

                {contactError && (
                  <p className="text-xs text-[#FF6FB5] font-semibold">{contactError}</p>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="btn-neon-green w-full min-h-[48px] text-xs sm:text-sm disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {sending ? 'Sending to Perth Studio...' : 'Send Message to Tamra'}
                </button>
              </form>
            )
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white/5 border border-[#00D4FF]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-display font-bold uppercase tracking-wider text-[#FFD166]">
                  Selected Price: AU${getCustomOrderPrice(size)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#7CF2C0] font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  Handmade in Perth · 5–10 Business Days
                </span>
              </div>

              {/* 1. Piece Type */}
              <div className="space-y-1.5">
                <span className="block text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF]">
                  1. Piece Type *
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {PIECE_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setPieceType(type)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-display font-bold uppercase tracking-wide transition-all cursor-pointer ${
                        pieceType === type
                          ? 'bg-[#FF2E9A]/25 border-[#FF2E9A] text-white'
                          : 'bg-white/5 border-white/15 text-[#E9D5FF] hover:border-[#00D4FF]/60'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Colour Mix */}
              <div className="space-y-1.5">
                <label
                  htmlFor="modal-custom-colours"
                  className="block text-xs font-display font-bold uppercase tracking-wider text-[#FF6FB5]"
                >
                  2. Colour Mix *
                </label>
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {COLOUR_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setColourMix(preset)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-display font-bold border transition-colors cursor-pointer ${
                        colourMix === preset
                          ? 'bg-[#00FF9D]/20 border-[#00FF9D] text-white'
                          : 'bg-white/5 border-white/15 text-[#E9D5FF]/85 hover:border-[#FF6FB5]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  id="modal-custom-colours"
                  type="text"
                  value={colourMix}
                  onChange={(e) => setColourMix(e.target.value)}
                  placeholder="Or type your own exact colour mix..."
                  className="cosmic-input text-sm"
                />
              </div>

              {/* 3. Size */}
              <div className="space-y-1.5">
                <span className="block text-xs font-display font-bold uppercase tracking-wider text-[#00FF9D]">
                  3. Hoop / Drop Size *
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSize(opt.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        size === opt.id
                          ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-white'
                          : 'bg-white/5 border-white/15 text-[#E9D5FF] hover:border-[#00FF9D]/60'
                      }`}
                    >
                      <span className="block font-display font-extrabold text-xs uppercase text-[#FFD166]">
                        {opt.label}
                      </span>
                      <span className="block text-[11px] text-[#E9D5FF]/80 mt-0.5">
                        {opt.detail}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Contact & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Your name (optional)"
                  aria-label="Your name"
                  className="cosmic-input text-sm"
                />
                <input
                  type="email"
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  placeholder="Email for updates (optional)"
                  aria-label="Your email"
                  className="cosmic-input text-sm"
                />
              </div>

              <textarea
                rows={2}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Optional notes: moon/star frame, K9 crystal prisms, amethyst, gift date..."
                aria-label="Optional custom notes"
                className="cosmic-input resize-y text-sm"
              />

              {customError && (
                <p className="text-xs text-[#FF6FB5] font-semibold">{customError}</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleCustomSubmit(false)}
                  className="btn-neon-primary min-h-[46px] text-xs"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Add Custom Piece to Cart
                </button>
                <button
                  type="button"
                  onClick={() => handleCustomSubmit(true)}
                  className="min-h-[46px] py-2.5 px-4 rounded-full bg-[#FFC439] hover:bg-[#FFD166] text-[#003087] font-display font-black text-xs tracking-tight flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Checkout with PayPal · AU${getCustomOrderPrice(size)}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
