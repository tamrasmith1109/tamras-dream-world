import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { formatProductPrice } from '../data/defaults';
import {
  getRecommendedProductsForGuide,
  SEO_GUIDES,
  type SeoGuideArticle,
} from '../data/guidesData';
import { getProductSlug } from '../utils/productSlug';
import type {
  AnalyticsProductAction,
  PageView,
  Product,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

interface SeoGuidesHubPageProps {
  article?: SeoGuideArticle;
  products: Product[];
  settings: StoreSettings;
  onNavigate: (
    page: PageView,
    opts?: {
      category?: ShopCategoryFilter;
      scrollToShop?: boolean;
      productSlug?: string;
      guideSlug?: string;
    },
  ) => void;
  onTrackProductClick?: (product: Product, action: AnalyticsProductAction) => void;
}

export const SeoGuidesHubPage: React.FC<SeoGuidesHubPageProps> = ({
  article,
  products,
  settings,
  onNavigate,
  onTrackProductClick,
}) => {
  const recommendedProducts = useMemo(
    () => (article ? getRecommendedProductsForGuide(article, products) : []),
    [article, products],
  );

  const otherGuides = useMemo(
    () => (article ? SEO_GUIDES.filter((g) => g.slug !== article.slug) : SEO_GUIDES),
    [article],
  );

  // INDEX VIEW (/guides)
  if (!article) {
    return (
      <section
        aria-labelledby="guides-hub-heading"
        className="relative py-8 sm:py-12 px-3.5 sm:px-6 lg:px-8"
      >
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('home', { category: 'all', scrollToShop: true })}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-[#00D4FF]/45 hover:border-[#FF2E9A] text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#00D4FF]" />
              Back to Full Gallery
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs text-[#E9D5FF]/75 font-display uppercase tracking-wider"
            >
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('home');
                }}
                className="hover:text-[#00D4FF]"
              >
                Home
              </a>
              <span aria-hidden="true">/</span>
              <span className="text-[#FFD166] font-bold">Perth &amp; Decor Guides</span>
            </nav>
          </div>

          <header className="cosmic-panel p-6 sm:p-8 lg:p-10 space-y-3 border-[#00D4FF]/45">
            <p className="text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#7CF2C0]">
              Perth Studio Advice · Sunlight, Sizing, Gifting &amp; Nursery Care
            </p>
            <h1
              id="guides-hub-heading"
              className="font-display font-black uppercase text-2xl sm:text-4xl lg:text-5xl heading-cosmic leading-tight"
            >
              PERTH &amp; AUSTRALIAN DECOR GUIDES
            </h1>
            <p className="text-sm sm:text-base text-[#E9D5FF] max-w-3xl leading-relaxed">
              Practical Australian styling guides written from Tamra&apos;s Perth studio—covering
              Southern Hemisphere crystal rainbow placement, thoughtful housewarming gifts under
              AU$50, nursery wall safety, and measuring 32cm to 80cm dreamcatcher drops.
            </p>
          </header>

          {/* 4 Guide Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SEO_GUIDES.map((guide) => {
              const previewProds = getRecommendedProductsForGuide(guide, products).slice(0, 3);
              return (
                <article
                  key={guide.slug}
                  className="cosmic-card p-6 sm:p-7 flex flex-col justify-between gap-5 border-[#7B2FFF]/45"
                >
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-[#7CF2C0]">
                      <span>{guide.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{guide.readTime}</span>
                    </p>
                    <h2 className="font-display font-black text-xl sm:text-2xl text-white leading-snug">
                      <a
                        href={`/guides/${guide.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate('guide_article', { guideSlug: guide.slug });
                        }}
                        className="hover:text-[#00D4FF] transition-colors"
                      >
                        {guide.title}
                      </a>
                    </h2>
                    <p className="text-sm text-[#E9D5FF]/90 leading-relaxed">
                      {guide.heroSummary}
                    </p>

                    {/* Mini thumbnails of featured handmade pieces */}
                    {previewProds.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        {previewProds.map((p) => (
                          <img
                            key={p.id}
                            src={p.imageUrl}
                            alt={p.name}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-12 h-14 rounded-lg object-cover border border-white/15"
                          />
                        ))}
                        <span className="text-xs text-[#E9D5FF]/70 pl-1">
                          Includes {guide.recommendedSlugs.length} curated handmade picks
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-white/10">
                    <a
                      href={`/guides/${guide.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('guide_article', { guideSlug: guide.slug });
                      }}
                      className="btn-neon-blue text-xs"
                    >
                      <BookOpen className="w-4 h-4" />
                      Read Full Guide
                    </a>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Interactive Tools Cross-Links */}
          <aside className="cosmic-panel p-6 sm:p-7 border-[#FF2E9A]/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-display font-extrabold uppercase tracking-[0.18em] text-[#FFD166]">
                Interactive Planning Tools
              </p>
              <h2 className="font-display font-black uppercase text-lg sm:text-xl text-white">
                Try Pieces on Your Wall or Explore Crystal Meanings
              </h2>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a
                href="/visualizer"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('visualizer');
                }}
                className="btn-neon-primary text-xs"
              >
                Room Visualizer
              </a>
              <a
                href="/meanings"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('meanings');
                }}
                className="btn-neon-outline text-xs"
              >
                Crystal Meanings
              </a>
              <a
                href="/hint"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('hint');
                }}
                className="btn-neon-green text-xs"
              >
                Drop a Gift Hint
              </a>
            </div>
          </aside>
        </div>
      </section>
    );
  }

  // ARTICLE DETAIL VIEW (/guides/<slug>)
  return (
    <article
      aria-labelledby="guide-article-heading"
      className="relative py-8 sm:py-12 px-3.5 sm:px-6 lg:px-8"
    >
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Back & Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('guides')}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-[#00D4FF]/45 hover:border-[#FF2E9A] text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#00D4FF]" />
            All Perth Decor Guides
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-[#E9D5FF]/75 font-display uppercase tracking-wider"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="hover:text-[#00D4FF]"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <a
              href="/guides"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('guides');
              }}
              className="hover:text-[#00D4FF]"
            >
              Guides
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-[#FFD166] font-bold">{article.category}</span>
          </nav>
        </div>

        {/* Article Header */}
        <header className="cosmic-panel p-6 sm:p-9 space-y-4 border-[#00D4FF]/45">
          <p className="text-xs font-medium text-[#7CF2C0]">
            <span>{article.category}</span>
            <span aria-hidden="true"> · </span>
            <span>{article.readTime}</span>
            <span aria-hidden="true"> · </span>
            <span>Perth, WA Handmade Guide</span>
          </p>
          <h1
            id="guide-article-heading"
            className="font-display font-black text-2xl sm:text-4xl heading-cosmic leading-tight"
          >
            {article.title}
          </h1>
          <p className="text-sm sm:text-base text-[#E9D5FF] leading-relaxed">
            {article.heroSummary}
          </p>
        </header>

        {/* Article Body Sections */}
        <div className="cosmic-panel p-6 sm:p-9 space-y-8 border-white/12">
          {article.sections.map((section) => (
            <section key={section.heading} className="space-y-3.5">
              <h2 className="font-display font-black text-xl sm:text-2xl text-white">
                {section.heading}
              </h2>
              {section.paragraphs.map((para, idx) => (
                <p
                  key={idx}
                  className="text-sm sm:text-base text-[#E9D5FF]/95 leading-relaxed max-w-[72ch]"
                >
                  {para}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-2 pl-5 list-disc text-sm sm:text-base text-[#E9D5FF]/90 max-w-[70ch]">
                  {section.bullets.map((bullet, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {bullet}
                    </li>
                  ))}
                </ul>
              )}
              {section.tip && (
                <div className="rounded-2xl bg-[#00D4FF]/10 border border-[#00D4FF]/35 p-4 flex items-start gap-3 text-sm text-[#E9D5FF]">
                  <Lightbulb className="w-5 h-5 text-[#FFD166] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong className="text-[#FFD166]">Perth Studio Tip: </strong>
                    {section.tip}
                  </p>
                </div>
              )}
            </section>
          ))}

          {/* Interactive Tool CTA Inside Guide */}
          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#7CF2C0] font-semibold inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FF2E9A]" />
              Ready to try this in your own space?
            </p>
            <a
              href={`/${article.ctaTarget}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(article.ctaTarget);
              }}
              className="btn-neon-primary text-xs"
            >
              {article.ctaLabel}
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Mentioned Handmade Pieces From Catalog */}
        {recommendedProducts.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-black uppercase text-lg sm:text-2xl heading-cosmic-subtle">
                Featured Handmade Pieces in This Guide
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('home', { category: 'all', scrollToShop: true })}
                className="text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] cursor-pointer"
              >
                Shop All {products.length} Pieces →
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
              {recommendedProducts.map((product) => {
                const slug = getProductSlug(product);
                const priceLabel = formatProductPrice(product.price, settings).label;
                return (
                  <a
                    key={product.id}
                    href={`/product/${slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onTrackProductClick?.(product, 'view');
                      onNavigate('product', { productSlug: slug });
                    }}
                    className="cosmic-card overflow-hidden flex flex-col group rounded-2xl"
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden bg-[#070312]">
                      <img
                        src={product.imageUrl}
                        alt={product.imageAltText || product.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <h3 className="font-display font-extrabold text-xs sm:text-sm text-white group-hover:text-[#00D4FF] leading-snug line-clamp-2">
                          {product.name}
                        </h3>
                        <p className="text-[11px] text-[#E9D5FF]/75 truncate">
                          {product.dimensions || product.size}
                        </p>
                      </div>
                      <p className="text-sm font-display font-black text-[#FFD166] tabular-nums pt-1">
                        {priceLabel} AUD
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* Guide FAQs */}
        {article.faqs.length > 0 && (
          <section className="cosmic-panel p-6 sm:p-8 space-y-4 border-[#7B2FFF]/40">
            <h2 className="font-display font-black uppercase text-lg sm:text-xl text-white">
              Frequently Asked Questions
            </h2>
            <div className="space-y-2.5">
              {article.faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl bg-[#070312]/80 border border-white/12 px-4 py-3.5"
                >
                  <summary className="flex items-center justify-between gap-3 cursor-pointer list-none font-display font-bold text-sm sm:text-base text-white">
                    <span>{faq.question}</span>
                    <ChevronDown className="w-4 h-4 text-[#00D4FF] shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-2.5 text-sm text-[#E9D5FF]/90 leading-relaxed">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* More Guides */}
        <aside className="pt-4 border-t border-white/10 space-y-3">
          <h2 className="font-display font-extrabold uppercase text-sm sm:text-base tracking-wider text-[#00D4FF]">
            More Perth &amp; Decor Guides
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {otherGuides.map((g) => (
              <a
                key={g.slug}
                href={`/guides/${g.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('guide_article', { guideSlug: g.slug });
                }}
                className="p-4 rounded-2xl bg-white/5 hover:bg-[#00D4FF]/12 border border-white/12 hover:border-[#00D4FF]/60 transition-colors space-y-1"
              >
                <p className="text-[11px] text-[#7CF2C0]">{g.category}</p>
                <p className="font-display font-bold text-sm text-white leading-snug">
                  {g.shortTitle}
                </p>
              </a>
            ))}
          </div>
        </aside>
      </div>
    </article>
  );
};
