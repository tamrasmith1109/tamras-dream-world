import React from 'react';
import { ChevronDown, MapPin, Sparkles, Sun, Truck, Wand2 } from 'lucide-react';
import { PERTH_FAQ_ITEMS } from '../utils/seoMeta';
import type { PageView, ShopCategoryFilter } from '../types';

interface PerthSeoFaqSectionProps {
  onNavigate: (
    page: PageView,
    opts?: { category?: ShopCategoryFilter; scrollToShop?: boolean },
  ) => void;
}

export const PerthSeoFaqSection: React.FC<PerthSeoFaqSectionProps> = ({
  onNavigate,
}) => {
  return (
    <section
      id="perth-handmade-guide"
      aria-labelledby="perth-seo-heading"
      className="relative py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-t border-white/10"
    >
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Heading */}
        <div className="text-center max-w-3xl mx-auto space-y-2.5">
          <p className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#00FF9D]">
            <MapPin className="w-3.5 h-3.5" />
            Perth, Western Australia Studio
          </p>
          <h2
            id="perth-seo-heading"
            className="font-display font-black uppercase text-2xl sm:text-3xl heading-cosmic leading-tight"
          >
            Handmade in Perth, WA • Australia-Wide Shipping
          </h2>
          <p className="text-sm sm:text-base text-[#E9D5FF]/90 leading-relaxed">
            Every crystal sun catcher, dream catcher, and macrame wall hanging at Tam&apos;s Dream
            World is knotted and finished by hand in Perth, Western Australia — ready to gift or
            hang in a sunny Australian window.
          </p>
        </div>

        {/* Scannable Local Perth & Australian Gift Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="cosmic-card rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#FFD166]">
              <Sun className="w-4 h-4 shrink-0" />
              <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-white">
                Rainbow Crystal Sun Catchers
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#E9D5FF]/85 leading-relaxed">
              Strung with faceted K9 crystal prisms, rose quartz, and amethyst drops designed to
              catch bright morning and afternoon sunlight across bedrooms, kitchens, and living
              rooms.
            </p>
          </div>

          <div className="cosmic-card rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#FF6FB5]">
              <Sparkles className="w-4 h-4 shrink-0" />
              <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-white">
                Custom Dream Catchers in Perth
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#E9D5FF]/85 leading-relaxed">
              Looking for a meaningful Australian-made birthday, housewarming, or bedroom gift?
              Choose your hoop size and favourite colour mix for a custom handmade piece starting
              from AU$45.
            </p>
          </div>

          <div className="cosmic-card rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#00D4FF]">
              <Truck className="w-4 h-4 shrink-0" />
              <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-white">
                Tracked Australia-Wide Delivery
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#E9D5FF]/85 leading-relaxed">
              Ready-to-ship pieces are carefully gift-wrapped and dispatched from Perth in 1–3
              business days with Australia Post tracking — with free tracked shipping on orders
              over AU$80.
            </p>
          </div>
        </div>

        {/* Semantic Collapsible FAQs (<details> / <summary>) */}
        <div className="space-y-3">
          <h3 className="font-display font-extrabold uppercase text-sm sm:text-base tracking-wider text-[#7CF2C0] text-center">
            Frequently Asked Questions
          </h3>
          <div className="space-y-2.5">
            {PERTH_FAQ_ITEMS.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl bg-[#0D0522]/85 border border-white/15 open:border-[#00D4FF]/55 transition-colors"
              >
                <summary className="list-none flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 cursor-pointer select-none font-display font-bold text-sm sm:text-base text-white">
                  <span>{faq.question}</span>
                  <ChevronDown className="w-4 h-4 text-[#00D4FF] shrink-0 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="px-4 sm:px-5 pb-4 pt-0.5 text-xs sm:text-sm text-[#E9D5FF]/90 leading-relaxed border-t border-white/10">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>
        </div>

        {/* Subtle Custom CTA */}
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => onNavigate('custom')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] transition-colors cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            Have a custom colour palette in mind? Order a custom handmade piece →
          </button>
        </div>
      </div>
    </section>
  );
};
