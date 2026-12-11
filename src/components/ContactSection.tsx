import React, { useState } from 'react';
import { Mail, Send, Sparkles, CheckCircle2, MessageCircleHeart } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { StoreSettings } from '../types';

interface ContactSectionProps {
  settings: StoreSettings;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ settings }) => {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentNote, setSentNote] = useState('');

  const tamEmail = settings.tamEmail?.trim() || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSentNote('');

    if (!senderName.trim() || !senderEmail.trim() || !body.trim()) {
      setError('Please fill in your name, email, and message.');
      return;
    }

    setSubmitting(true);
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    try {
      await setDoc(doc(db, 'messages', messageId), {
        senderName: senderName.trim().slice(0, 120),
        senderEmail: senderEmail.trim().slice(0, 160),
        body: body.trim().slice(0, 2500),
        isReadByAdmin: false,
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setSubmitting(false);
      handleFirestoreError(err, OperationType.CREATE, `messages/${messageId}`);
      return;
    }

    // Trigger real email notification to Tam via backend
    let deliveryNote = 'Message saved for Tamra!';
    try {
      const res = await fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'message',
          toEmail: tamEmail,
          replyTo: senderEmail.trim(),
          subject: `New Message from ${senderName.trim()} — Tamra's Dream World`,
          summaryText: [
            `New Customer Message — Tamra's Dream World`,
            `-----------------------------------------`,
            `From: ${senderName.trim()}`,
            `Email: ${senderEmail.trim()}`,
            ``,
            `Message:`,
            body.trim(),
          ].join('\n'),
        }),
      });
      const data = await res.json();
      if (data?.delivered) {
        deliveryNote = `Your message was sent straight to Tamra’s inbox!`;
      } else {
        deliveryNote = `Your message has been delivered to Tamra’s Admin inbox!`;
      }
    } catch {
      deliveryNote = `Your message has been saved in Tamra’s Admin inbox!`;
    }

    setSubmitting(false);
    setSentNote(deliveryNote);
    setSenderName('');
    setSenderEmail('');
    setBody('');
  };

  return (
    <section id="contact" className="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto space-y-4 mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FF2E9A]/15 border border-[#FF2E9A]/60 text-[#FF6FB5] text-xs font-display font-extrabold uppercase tracking-[0.2em]">
            <MessageCircleHeart className="w-3.5 h-3.5 text-[#00FF9D]" />
            Direct To Studio
            <Sparkles className="w-3.5 h-3.5 text-[#00D4FF]" />
          </div>
          <h2 className="font-display font-black uppercase text-4xl sm:text-5xl heading-cosmic">
            MESSAGE TAMRA
          </h2>
          <p className="text-[#E9D5FF] text-base sm:text-lg">
            Have a question about shipping, custom colours, wholesale gifts, or a piece
            you fell in love with? Drop Tamra a message or email her directly!
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Direct Email Tam Card */}
          <div className="lg:col-span-5 cosmic-panel p-7 flex flex-col justify-between gap-6 border-[#FF2E9A]/50">
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF2E9A] to-[#00D4FF] flex items-center justify-center shadow-[0_0_24px_rgba(255,46,154,0.55)]">
                <Mail className="w-7 h-7 text-white" />
              </div>
              <h3 className="font-display font-black uppercase text-2xl text-white">
                Email Tam Directly
              </h3>
              <p className="text-sm sm:text-base text-[#E9D5FF] leading-relaxed">
                Prefer to send photos of your room or inspiration pics straight from your
                inbox? Tap below to email Tam directly anytime.
              </p>

              <div className="rounded-2xl bg-white/5 border border-[#00D4FF]/45 p-4 space-y-1">
                <span className="text-[11px] font-display font-bold uppercase tracking-widest text-[#00FF9D] block">
                  Tam&apos;s Studio Email
                </span>
                {tamEmail ? (
                  <a
                    href={`mailto:${tamEmail}`}
                    className="text-base sm:text-lg font-bold text-[#00D4FF] hover:text-[#FF6FB5] break-all transition-colors"
                  >
                    {tamEmail}
                  </a>
                ) : (
                  <p className="text-sm text-[#FFD166]">
                    Set Tam&apos;s email in Admin Panel → Store Settings so it displays
                    here and receives instant order alerts.
                  </p>
                )}
              </div>
            </div>

            {tamEmail ? (
              <a
                href={`mailto:${tamEmail}?subject=${encodeURIComponent(
                  "Hello from Tamra's Dream World!",
                )}`}
                className="btn-neon-primary w-full text-sm"
              >
                <Mail className="w-4 h-4" />
                Email Tam
              </a>
            ) : (
              <div className="text-xs text-[#E9D5FF]/70">
                Messages sent on the right are always saved in Tam&apos;s Admin Panel.
              </div>
            )}
          </div>

          {/* Contact Form Card */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 cosmic-panel p-7 sm:p-8 space-y-5 border-[#00D4FF]/50"
          >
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
