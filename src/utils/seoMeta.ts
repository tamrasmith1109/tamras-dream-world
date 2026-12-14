import { getProductSlug, sanitizeMediaUrl } from './productSlug';
import type { SeoGuideArticle } from '../data/guidesData';
import type { SeoCollectionConfig } from '../data/seoCollections';
import type { PageView, Product, StoreSettings } from '../types';

const DYNAMIC_JSONLD_ID = 'tdw-dynamic-jsonld';

export const PERTH_FAQ_ITEMS: Array<{ question: string; answer: string }> = [
  {
    question: 'How do I hang crystal sun catchers for maximum rainbows?',
    answer:
      'Hang your crystal sun catcher inside a north- or east-facing window where direct morning or afternoon sunlight hits the faceted K9 crystal prism. Hanging it 15–30cm from the glass lets the prism rotate gently and throw bright rainbow specks across your walls and ceiling.',
  },
  {
    question: 'Can I order a custom dream catcher or sun catcher in Perth, WA?',
    answer:
      'Yes! Tamra hand-weaves custom dream catchers, crystal sun catchers, and macrame wall hangings to order from her Perth studio starting from AU$45. Pick your piece type, colour palette, and hoop size on the Custom Orders page; turnaround is 5–10 business days before tracked dispatch.',
  },
  {
    question: 'How fast is shipping across Perth and Australia-wide?',
    answer:
      'All ready-to-ship handmade pieces are packed protectively and dispatched from Perth, Western Australia within 1–3 business days with Australia Post tracking. Standard tracked delivery takes 2–4 business days within WA and 4–7 business days to Sydney, Melbourne, Brisbane, Adelaide, Hobart, Canberra, and Darwin—with FREE tracked shipping across Australia on orders over AU$80.',
  },
  {
    question: 'Are these handmade pieces suitable as gifts or for nurseries?',
    answer:
      'Every sun catcher and dream catcher makes a thoughtful Australian-made birthday, housewarming, or baby shower gift. Please note that all items contain small beads, crystals, and cords and are decorative wall or window hangings only—not toys—and must be hung securely well out of reach of babies, cots, and young children.',
  },
  {
    question: 'How should I care for my handmade dream catcher or crystal prism?',
    answer:
      'Keep dream catchers and macrame wall hangings indoors away from moisture, and gently brush dust off feathers or cotton cord with a soft dry cloth. For crystal sun catchers, wipe the prism occasionally with a dry microfibre cloth to keep the rainbow refraction sparkling clear.',
  },
];

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(schemas: Record<string, unknown>[]): void {
  if (typeof document === 'undefined') return;
  let script = document.getElementById(DYNAMIC_JSONLD_ID) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = DYNAMIC_JSONLD_ID;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(
    schemas.length === 1 ? schemas[0] : { '@context': 'https://schema.org', '@graph': schemas },
  );
}

function resolveOrigin(settings: StoreSettings): string {
  const baseDomain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  return `https://${baseDomain}`;
}

function toAbsoluteAsset(urlOrPath: string, origin: string): string {
  const cleaned = sanitizeMediaUrl(urlOrPath, 'image');
  if (!cleaned || cleaned.startsWith('data:')) return `${origin}/og-image.jpg`;
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) return cleaned;
  return `${origin}${cleaned.startsWith('/') ? '' : '/'}${cleaned}`;
}

function normalizePriceString(rawPrice: string, fallback = '49.00'): string {
  const num = Number(String(rawPrice || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num.toFixed(2) : fallback;
}

export function applyDynamicSeoMeta(params: {
  page: PageView;
  isFinderRoute?: boolean;
  product?: Product;
  productSlug?: string | null;
  collection?: SeoCollectionConfig;
  collectionProducts?: Product[];
  guide?: SeoGuideArticle;
  settings: StoreSettings;
  productsCount?: number;
}): void {
  if (typeof document === 'undefined') return;

  try {
    const {
      page,
      isFinderRoute,
      product,
      productSlug,
      collection,
      collectionProducts,
      guide,
      settings,
    } = params;
    const origin = resolveOrigin(settings);
    const currencySym = settings.currencySymbol || 'AU$';

    // 1. Hidden /promo-helper route: strictly noindex, nofollow
    if (page === 'promo_helper') {
      document.title = "Social Caption Helper | Tam's Dream World";
      upsertMeta('name', 'robots', 'noindex, nofollow');
      upsertMeta(
        'name',
        'description',
        "Internal social media caption helper for Tam's Dream World.",
      );
      upsertCanonical(`${origin}/promo-helper`);
      const existing = document.getElementById(DYNAMIC_JSONLD_ID);
      if (existing) existing.remove();
      return;
    }

    // Standard indexable storefront routes
    upsertMeta('name', 'robots', 'index, follow');

    const localBusinessSchema: Record<string, unknown> = {
      '@type': ['Store', 'LocalBusiness'],
      '@id': `${origin}/#business`,
      name: "Tam's Dream World",
      alternateName: ['tamsdreamworld', "Tamra's Dream World"],
      url: `${origin}/`,
      image: `${origin}/og-image.jpg`,
      logo: `${origin}/og-image.jpg`,
      description:
        'Handmade dream catchers, K9 crystal sun catchers, and macrame wall hangings crafted by Tamra in Perth, WA. 1–3 business day tracked Australia-wide shipping.',
      priceRange: 'AU$35 - AU$65',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Perth',
        addressRegion: 'WA',
        addressCountry: 'AU',
      },
      areaServed: [
        { '@type': 'City', name: 'Perth' },
        { '@type': 'Country', name: 'Australia' },
      ],
    };

    if (page === 'product' && product) {
      const priceNum = normalizePriceString(product.price);
      const priceLabel = `${currencySym}${priceNum}`;
      const slug = getProductSlug(product);
      const canonicalUrl = `${origin}/product/${slug}`;
      const ogImage = toAbsoluteAsset(product.imageUrl, origin);
      const title = `${product.name} (${priceLabel}) | Tam's Dream World`;
      const desc =
        `${product.name} handmade by Tamra in Perth, WA. ${product.dimensions || product.size}. ${product.materials}. 1–3 business day tracked AU shipping.`.slice(
          0,
          160,
        );

      document.title = title;
      upsertMeta('name', 'description', desc);
      upsertCanonical(canonicalUrl);
      upsertMeta('property', 'og:site_name', "Tam's Dream World");
      upsertMeta('property', 'og:type', 'product');
      upsertMeta('property', 'og:title', title);
      upsertMeta('property', 'og:description', desc);
      upsertMeta('property', 'og:url', canonicalUrl);
      upsertMeta('property', 'og:image', ogImage);
      upsertMeta('property', 'og:image:alt', product.imageAltText || product.name);
      upsertMeta('property', 'product:price:amount', priceNum);
      upsertMeta('property', 'product:price:currency', 'AUD');
      upsertMeta('name', 'twitter:card', 'summary_large_image');
      upsertMeta('name', 'twitter:title', title);
      upsertMeta('name', 'twitter:description', desc);
      upsertMeta('name', 'twitter:image', ogImage);

      const inStock =
        product.inStock !== false &&
        (typeof product.stockCount !== 'number' || product.stockCount > 0);

      upsertMeta('property', 'og:availability', inStock ? 'instock' : 'out of stock');

      const productSchema: Record<string, unknown> = {
        '@type': 'Product',
        name: product.name,
        sku: product.id,
        url: canonicalUrl,
        image: [ogImage],
        description: `${product.details} Dimensions: ${product.dimensions || product.size}. Materials: ${product.materials}. Handmade in Perth, WA.`,
        material: product.materials,
        color: product.colours,
        brand: {
          '@type': 'Brand',
          name: "Tam's Dream World",
        },
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'AUD',
          price: priceNum,
          availability: inStock
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          areaServed: { '@type': 'Country', name: 'Australia' },
          seller: {
            '@type': 'LocalBusiness',
            name: "Tam's Dream World",
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'Perth',
              addressRegion: 'WA',
              addressCountry: 'AU',
            },
          },
        },
      };

      upsertJsonLd([localBusinessSchema, productSchema]);
      return;
    }

    if (page === 'collection' && collection) {
      const canonicalUrl = `${origin}/${collection.slug}`;
      const leadImage = collectionProducts?.[0]?.imageUrl
        ? toAbsoluteAsset(collectionProducts[0].imageUrl, origin)
        : `${origin}/og-image.jpg`;

      document.title = collection.metaTitle;
      upsertMeta('name', 'description', collection.metaDescription.slice(0, 160));
      upsertCanonical(canonicalUrl);
      upsertMeta('property', 'og:site_name', "Tam's Dream World");
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:title', collection.metaTitle);
      upsertMeta('property', 'og:description', collection.metaDescription);
      upsertMeta('property', 'og:url', canonicalUrl);
      upsertMeta('property', 'og:image', leadImage);
      upsertMeta('name', 'twitter:card', 'summary_large_image');
      upsertMeta('name', 'twitter:title', collection.metaTitle);
      upsertMeta('name', 'twitter:description', collection.metaDescription);
      upsertMeta('name', 'twitter:image', leadImage);

      const listItems = (collectionProducts || []).slice(0, 48).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${origin}/product/${getProductSlug(item)}`,
        name: item.name,
      }));

      const collectionSchema: Record<string, unknown> = {
        '@type': 'CollectionPage',
        name: collection.h1,
        description: collection.metaDescription,
        url: canonicalUrl,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: listItems.length,
          itemListElement: listItems,
        },
      };

      upsertJsonLd([localBusinessSchema, collectionSchema]);
      return;
    }

    if (page === 'guide_article' && guide) {
      const canonicalUrl = `${origin}/guides/${guide.slug}`;
      const ogImage = `${origin}/og-image.jpg`;
      document.title = guide.metaTitle;
      upsertMeta('name', 'description', guide.metaDescription.slice(0, 160));
      upsertCanonical(canonicalUrl);
      upsertMeta('property', 'og:site_name', "Tam's Dream World");
      upsertMeta('property', 'og:type', 'article');
      upsertMeta('property', 'og:title', guide.metaTitle);
      upsertMeta('property', 'og:description', guide.metaDescription);
      upsertMeta('property', 'og:url', canonicalUrl);
      upsertMeta('property', 'og:image', ogImage);
      upsertMeta('name', 'twitter:card', 'summary_large_image');
      upsertMeta('name', 'twitter:title', guide.metaTitle);
      upsertMeta('name', 'twitter:description', guide.metaDescription);
      upsertMeta('name', 'twitter:image', ogImage);

      const schemas: Record<string, unknown>[] = [
        localBusinessSchema,
        {
          '@type': 'Article',
          headline: guide.title,
          description: guide.metaDescription,
          datePublished: guide.publishedDate,
          dateModified: guide.publishedDate,
          mainEntityOfPage: canonicalUrl,
          image: ogImage,
          author: { '@type': 'Person', name: 'Tamra' },
          publisher: {
            '@type': 'Organization',
            name: "Tam's Dream World",
            logo: { '@type': 'ImageObject', url: ogImage },
          },
        },
      ];
      if (guide.faqs.length > 0) {
        schemas.push({
          '@type': 'FAQPage',
          mainEntity: guide.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        });
      }
      upsertJsonLd(schemas);
      return;
    }

    const pageConfigs: Record<
      Exclude<PageView, 'product' | 'collection' | 'guide_article' | 'promo_helper'>,
      { path: string; title: string; description: string }
    > = {
      home: {
        path: '/',
        title: "Tam's Dream World – Handmade Dream Catchers & Sun Catchers Perth",
        description:
          'Shop handmade dream catchers, K9 crystal sun catchers, and macrame wall hangings crafted in Perth, WA. 1–3 day tracked AU shipping (free over AU$80).',
      },
      visualizer: {
        path: '/visualizer',
        title: "Interactive Room Wall Visualizer (32cm–80cm) | Tam's Dream World",
        description:
          'Preview all 48 handmade Perth dream catchers and crystal sun catchers on 4 sunlit Australian room walls or upload your own wall photo at true 32cm–80cm scale.',
      },
      meanings: {
        path: '/meanings',
        title: "Crystal, Colour & Dreamcatcher Symbol Meaning Guide | Tam's Dream World",
        description:
          'Searchable guide to K9 crystal prisms, amethyst, rose quartz, copper Tree of Life, crescent moons, owls, and dreamcatcher colour meanings with matching Perth pieces.',
      },
      hint: {
        path: '/hint',
        title: "Drop a Gift Hint & Custom Dream Piece Builder | Tam's Dream World",
        description:
          'Send a shareable gift hint link for any of 48 handmade pieces or build a custom Perth dream catcher or sun catcher from AU$45 by choosing shape, colours, and crystals.',
      },
      guides: {
        path: '/guides',
        title: "Perth & Australian Home Decor Guides | Tam's Dream World",
        description:
          'Practical Australian styling guides for hanging crystal sun catchers, Perth housewarming gifts under AU$50, nursery wall safety, and dreamcatcher drop sizing.',
      },
      about: {
        path: '/about',
        title: "About Tamra – Handmade in Perth, WA | Tam's Dream World",
        description:
          "Meet Tamra, maker behind Tam's Dream World in Perth, Western Australia. Every crystal sun catcher and woven dream catcher is knotted and finished by hand.",
      },
      custom: {
        path: '/custom',
        title: "Custom Dream Catchers & Sun Catchers Perth | Tam's Dream World",
        description:
          'Order a custom handmade sun catcher, dream catcher, or macrame wall hanging from Perth, WA. From AU$45 with 5–10 business day turnaround.',
      },
      contact: {
        path: '/contact',
        title: "Contact Tamra – Perth Handmade Studio | Tam's Dream World",
        description:
          'Message Tamra in Perth, Western Australia about crystal sun catchers, dream catchers, Australian gift shipping, or custom colour orders.',
      },
    };

    const cfg =
      isFinderRoute
        ? {
            path: '/finder',
            title: "Find Your Dream Piece – Gift & Room Finder | Tam's Dream World",
            description:
              'Answer 3 quick questions to match handmade Perth crystal sun catchers and boho dream catchers to your room vibe, colour palette, and gift recipient.',
          }
        : page === 'product'
          ? {
              path: productSlug ? `/product/${productSlug}` : '/',
              title: "Handmade Piece | Tam's Dream World",
              description: pageConfigs.home.description,
            }
          : page === 'collection' || page === 'guide_article'
            ? pageConfigs.home
            : pageConfigs[page];

    const canonicalUrl = `${origin}${cfg.path}`;
    document.title = cfg.title;
    upsertMeta('name', 'description', cfg.description);
    upsertCanonical(canonicalUrl);
    upsertMeta('property', 'og:site_name', "Tam's Dream World");
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:title', cfg.title);
    upsertMeta('property', 'og:description', cfg.description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', `${origin}/og-image.jpg`);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', cfg.title);
    upsertMeta('name', 'twitter:description', cfg.description);
    upsertMeta('name', 'twitter:image', `${origin}/og-image.jpg`);

    const schemas: Record<string, unknown>[] = [localBusinessSchema];
    if (page === 'home') {
      schemas.push({
        '@type': 'FAQPage',
        mainEntity: PERTH_FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      });
    } else if (page === 'visualizer' || page === 'hint') {
      schemas.push({
        '@type': 'WebApplication',
        name: cfg.title,
        url: canonicalUrl,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'All',
        description: cfg.description,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'AUD' },
      });
    } else if (page === 'meanings') {
      schemas.push({
        '@type': 'CollectionPage',
        name: cfg.title,
        url: canonicalUrl,
        description: cfg.description,
      });
    } else if (page === 'guides') {
      schemas.push({
        '@type': 'Blog',
        name: "Tam's Dream World Perth & Decor Guides",
        url: canonicalUrl,
        description: cfg.description,
      });
    }

    upsertJsonLd(schemas);
  } catch {
    // Graceful no-op so SEO metadata injection can never disrupt storefront rendering
  }
}
