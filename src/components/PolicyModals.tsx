import React, { useEffect } from 'react';
import {
  X,
  Truck,
  RotateCcw,
  FileText,
  ShieldAlert,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import type { PolicyModalType } from '../types';

interface PolicyModalsProps {
  activePolicy: PolicyModalType | null;
  onSelectPolicy: (policy: PolicyModalType) => void;
  onClose: () => void;
  onOpenContact?: () => void;
}

const POLICY_TABS: Array<{
  id: PolicyModalType;
  label: string;
  shortLabel: string;
}> = [
  { id: 'shipping', label: 'Shipping & Delivery', shortLabel: 'Shipping' },
  { id: 'returns', label: 'Returns & Refunds (ACL)', shortLabel: 'Returns' },
  { id: 'privacy', label: 'Privacy & Terms', shortLabel: 'Privacy' },
  { id: 'safety', label: 'Safety & Care Notice', shortLabel: 'Safety' },
];

export const PolicyModals: React.FC<PolicyModalsProps> = ({
  activePolicy,
  onSelectPolicy,
  onClose,
  onOpenContact,
}) => {
  useEffect(() => {
    if (!activePolicy) return;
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
  }, [activePolicy, onClose]);

  if (!activePolicy) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
      className="fixed inset-0 z-50 bg-[#04010C]/86 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="cosmic-panel w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col border-[#00D4FF]/55 shadow-[0_0_55px_rgba(0,212,255,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {activePolicy === 'shipping' && <Truck className="w-5 h-5 text-[#00FF9D] shrink-0" />}
            {activePolicy === 'returns' && <RotateCcw className="w-5 h-5 text-[#00D4FF] shrink-0" />}
            {activePolicy === 'privacy' && <FileText className="w-5 h-5 text-[#FF6FB5] shrink-0" />}
            {activePolicy === 'safety' && <ShieldAlert className="w-5 h-5 text-[#FFD166] shrink-0" />}
            <h2
              id="policy-modal-title"
              className="font-display font-black uppercase text-lg sm:text-2xl heading-cosmic truncate"
            >
              {activePolicy === 'shipping' && 'Shipping & Delivery Info'}
              {activePolicy === 'returns' && 'Returns & Refunds Policy'}
              {activePolicy === 'privacy' && 'Privacy Policy & Terms of Service'}
              {activePolicy === 'safety' && 'Safety & Care Notice'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy dialog"
            className="icon-btn-neon !w-10 !h-10 shrink-0"
          >
            <X className="w-5 h-5 text-[#FF6FB5]" />
          </button>
        </div>

        {/* Policy Switcher Bar */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-white/10 bg-[#070312]/80 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {POLICY_TABS.map((tab) => {
            const active = activePolicy === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectPolicy(tab.id)}
                className={`shrink-0 whitespace-nowrap min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-display font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-white'
                    : 'bg-white/5 border-white/10 text-[#E9D5FF]/80 hover:border-[#FF6FB5]/60 hover:text-white'
                }`}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5 text-sm text-[#E9D5FF] leading-relaxed">
          {activePolicy === 'shipping' && (
            <>
              <div className="rounded-2xl bg-[#00FF9D]/10 border border-[#00FF9D]/40 p-4 flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#00FF9D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-display font-extrabold uppercase text-xs tracking-wider text-[#00FF9D]">
                    Handcrafted &amp; Dispatched From Perth, Western Australia
                  </p>
                  <p className="text-white text-sm mt-1">
                    Flat-rate tracked Australia-wide shipping:{' '}
                    <strong className="text-[#FFD166]">AU$9.95</strong> on orders under AU$80,
                    and <strong className="text-[#00FF9D]">FREE</strong> on all orders over{' '}
                    <strong className="text-[#FFD166]">AU$80.00</strong>.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-display font-extrabold uppercase text-sm text-[#00D4FF]">
                  Dispatch Timeframes
                </h3>
                <ul className="space-y-2 list-disc pl-5">
                  <li>
                    <strong className="text-white">Ready-Made Gallery Pieces:</strong> Packed
                    and dispatched within <strong className="text-white">1–3 business days</strong>{' '}
                    from Perth, WA with Australia Post tracking.
                  </li>
                  <li>
                    <strong className="text-white">Custom Colour &amp; Size Orders:</strong>{' '}
                    Handmade to order by Tamra in{' '}
                    <strong className="text-white">5–10 business days</strong> before tracked
                    dispatch.
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="font-display font-extrabold uppercase text-sm text-[#00D4FF]">
                  Australia-Wide Tracked Delivery
                </h3>
                <ul className="space-y-2 list-disc pl-5">
                  <li>
                    <strong className="text-white">Orders AU$80.00 &amp; over:</strong>{' '}
                    <strong className="text-[#00FF9D]">FREE</strong> tracked Australia Post
                    parcel delivery anywhere in Australia.
                  </li>
                  <li>
                    <strong className="text-white">Orders under AU$80.00:</strong>{' '}
                    <strong className="text-[#FFD166]">AU$9.95 flat-rate</strong> tracked
                    Australia Post parcel delivery (estimated 2–4 business days within WA; 4–8
                    business days interstate to NSW, VIC, QLD, SA, TAS, ACT &amp; NT).
                  </li>
                  <li>
                    <strong className="text-white">Protective Packaging:</strong> Every dream
                    catcher and crystal suncatcher is placed in a protective gift pouch and
                    cushioned box so feathers, hoops, and K9 crystal prisms arrive safely.
                  </li>
                  <li>
                    <strong className="text-white">Shipping Outside Australia?</strong> Online
                    checkout covers Australia-wide delivery. If you are in New Zealand or
                    overseas, please message Tamra first for a custom tracked Australia Post
                    International quote.
                  </li>
                </ul>
              </div>
            </>
          )}

          {activePolicy === 'returns' && (
            <>
              <div className="rounded-2xl bg-[#00D4FF]/10 border border-[#00D4FF]/40 p-4 space-y-1.5">
                <p className="font-display font-extrabold uppercase text-xs tracking-wider text-[#00D4FF]">
                  Australian Consumer Law (ACL) Guarantee
                </p>
                <p className="text-white text-sm">
                  Our goods come with guarantees that cannot be excluded under the Australian
                  Consumer Law. You are entitled to a replacement or refund for a major failure
                  and compensation for any other reasonably foreseeable loss or damage. You are
                  also entitled to have the goods repaired or replaced if the goods fail to be
                  of acceptable quality and the failure does not amount to a major failure.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="font-display font-extrabold uppercase text-sm text-[#00FF9D]">
                  Faulty or Damaged-in-Transit Items
                </h3>
                <p>
                  If your piece arrives damaged in transit or has a crafting fault, please
                  contact Tamra within <strong className="text-white">7 days of delivery</strong>{' '}
                  with your order number and a clear photo of the item and packaging. We will
                  promptly arrange a free replacement, repair, or full AU$ refund to your
                  original PayPal payment method — including return shipping where required.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="font-display font-extrabold uppercase text-sm text-[#FF6FB5]">
                  Change of Mind &amp; Custom Orders
                </h3>
                <ul className="space-y-2 list-disc pl-5">
                  <li>
                    <strong className="text-white">Ready-Made Gallery Pieces:</strong> Unused
                    items in original condition may be returned within{' '}
                    <strong className="text-white">14 days of delivery</strong> for store credit
                    or refund (buyer covers tracked return postage).
                  </li>
                  <li>
                    <strong className="text-white">Custom-Made Creations:</strong> Because custom
                    dream catchers and sun catchers are handcrafted specifically to your chosen
                    colours and hoop size, change-of-mind cancellations or refunds are not
                    available once crafting begins. Your full ACL rights for faulty or
                    not-as-described items always apply.
                  </li>
                </ul>
              </div>
            </>
          )}

          {activePolicy === 'privacy' && (
            <>
              <div className="space-y-3">
                <h3 className="font-display font-extrabold uppercase text-sm text-[#FF6FB5]">
                  Privacy Policy (Australian Privacy Principles)
                </h3>
                <p>
                  Tam&apos;s Dream World (<strong className="text-white">tamsdreamworld.com</strong>,
                  an independent Australian handmade studio operated by Tamra in Perth, Western
                  Australia — contact:{' '}
                  <strong className="text-[#00D4FF]">hello@tamsdreamworld.com</strong>) respects
                  your privacy in line with the <em>Privacy Act 1988 (Cth)</em> and Australian
                  Privacy Principles.
                </p>
                <ul className="space-y-2 list-disc pl-5">
                  <li>
                    <strong className="text-white">Information We Collect:</strong> Only the
                    details you voluntarily provide at checkout or via our contact/custom order
                    form (your name, email address, optional phone number, delivery address, and
                    order preferences).
                  </li>
                  <li>
                    <strong className="text-white">Secure PayPal Payments:</strong> All checkout
                    transactions are processed securely through PayPal. Tam&apos;s Dream World
                    never sees, processes, or stores your credit card or banking numbers.
                  </li>
                  <li>
                    <strong className="text-white">How We Use Your Details:</strong> Strictly to
                    craft and post your order, send Australia Post tracking updates, answer your
                    inquiries, or send Dream Club updates if you opted in. We never sell or rent
                    your personal details to third parties.
                  </li>
                  <li>
                    <strong className="text-white">Access &amp; Removal:</strong> You may ask
                    to view, correct, or delete your stored contact information at any time via
                    our Contact form.
                  </li>
                </ul>
              </div>

              <div className="space-y-3 pt-3 border-t border-white/10">
                <h3 className="font-display font-extrabold uppercase text-sm text-[#00D4FF]">
                  Terms of Service
                </h3>
                <ul className="space-y-2 list-disc pl-5">
                  <li>
                    <strong className="text-white">Pricing &amp; Currency:</strong> All prices
                    are listed in Australian Dollars (<strong className="text-white">AU$ / AUD</strong>).
                  </li>
                  <li>
                    <strong className="text-white">Handmade Uniqueness:</strong> Every piece is
                    individually knotted, beaded, and finished by hand. Subtle variations in
                    feather placement, natural crystals, and cord texture are part of each
                    one-of-a-kind piece&apos;s character.
                  </li>
                  <li>
                    <strong className="text-white">Governing Law:</strong> These terms are
                    governed by the laws of Western Australia and the Commonwealth of Australia.
                  </li>
                </ul>
              </div>
            </>
          )}

          {activePolicy === 'safety' && (
            <>
              <div className="rounded-2xl bg-[#FFD166]/14 border-2 border-[#FFD166]/65 p-4 space-y-2">
                <div className="flex items-center gap-2 text-[#FFD166] font-display font-black uppercase text-xs sm:text-sm tracking-wider">
                  <ShieldAlert className="w-5 h-5 shrink-0" />
                  Important Decorative &amp; Nursery Safety Warning
                </div>
                <p className="text-white font-semibold">
                  All dream catchers, crystal sun catchers, and macrame wall hangings from
                  Tam&apos;s Dream World are decorative wall and window hangings ONLY — they are{' '}
                  <span className="text-[#FFD166] underline">NOT toys</span>.
                </p>
                <ul className="space-y-1.5 list-disc pl-5 text-white/95">
                  <li>
                    Items contain <strong>small beads, wire, crystals, feathers, and hanging cords</strong>{' '}
                    which may pose a choking or strangulation hazard if handled by infants or
                    toddlers.
                  </li>
                  <li>
                    In nurseries and children&apos;s bedrooms,{' '}
                    <strong>
                      always hang securely out of reach of babies and young children
                    </strong>{' '}
                    — never directly above a cot, crib, bassinet, change table, or playpen where
                    cords or parts could be pulled down or reached.
                  </li>
                  <li>
                    Ensure wall hooks, nails, or window suction hooks are securely fastened
                    before hanging.
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="font-display font-extrabold uppercase text-sm text-[#00FF9D]">
                  Care Instructions
                </h3>
                <ul className="space-y-2 list-disc pl-5">
                  <li>
                    <strong className="text-white">Indoor Display Only:</strong> Keep pieces dry
                    and sheltered from rain, heavy humidity, and strong outdoor wind.
                  </li>
                  <li>
                    <strong className="text-white">Dream Catchers &amp; Macrame:</strong> Gently
                    shake to fluff feathers, smooth cotton tassels with your fingers, and keep
                    away from candles or open flames.
                  </li>
                  <li>
                    <strong className="text-white">Sun Catchers &amp; Crystals:</strong> Hang in
                    direct morning or afternoon window light for the brightest rainbow prisms.
                    Wipe K9 crystals and acrylic prisms lightly with a soft, dry microfibre
                    cloth.
                  </li>
                </ul>
              </div>
            </>
          )}
        </div>

        {/* Footer Action */}
        <div className="p-4 sm:px-6 border-t border-white/10 bg-[#070312]/95 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#7CF2C0]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Perth, Western Australia · Australian Consumer Law Compliant
          </span>
          <div className="flex items-center gap-2.5">
            {onOpenContact && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenContact();
                }}
                className="min-h-[40px] px-4 rounded-full border border-[#00D4FF]/55 text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-white hover:border-[#00D4FF] cursor-pointer"
              >
                Ask Tamra a Question
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="btn-neon-primary !min-h-[40px] !py-1.5 px-5 text-xs"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
