import { CATALOG_RAW_PRODUCTS, type RawCatalogProduct } from '../data/catalogRaw';
import {
  SEO_GUIDES,
  type SeoGuideArticle,
} from '../data/guidesData';
import { MEANING_ENTRIES } from '../data/meaningsData';
import {
  deriveProductAestheticTags,
  getNumericAudPrice,
  SEO_COLLECTIONS,
  type AestheticTag,
  type SeoCollectionConfig,
} from '../data/seoCollections';
import {
  DEFAULT_PERTH_DISPATCH_TEXT,
  getProductSlug,
  sanitizeMediaUrl,
} from './productSlug';
import { PERTH_FAQ_ITEMS } from './seoMeta';
import type { Product, ProductCategory, StoreSettings } from '../types';

export interface SsrProduct {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  colours: string;
  size: string;
  materials: string;
  details: string;
  whatsIncluded?: string;
  care?: string;
  dispatchTime: string;
  imageUrl: string;
  imageAltText: string;
  windowLightPhotos: string[];
  sunlightVideoUrl: string;
  priceAUD: number;
  price: string;
  inStock: boolean;
  stockCount: number;
  featured: boolean;
  tags: AestheticTag[];
}

export const DEFAULT_SSR_SETTINGS: StoreSettings = {
  tamEmail: '',
  domain: 'tamsdreamworld.com',
  announcementText:
    'Handmade in Perth, WA • 1–3 Business Day Dispatch • Tracked Australia-Wide Shipping (Free over AU$80)',
  aboutStory: '',
  aboutPhotoUrl: '',
  logoUrl: '',
  enableRealPrices: true,
  currencySymbol: 'AU$',
  freeShippingThresholdAUD: 80,
};

export function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data, null, 2)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function normalizePriceNumber(raw: string): string {
  const num = Number(String(raw || '').replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) return '49.00';
  return num.toFixed(2);
}

function formatAudDisplay(rawPrice: string, settings: StoreSettings): string {
  if (!settings.enableRealPrices || !String(rawPrice || '').trim()) {
    return 'Price Coming Soon';
  }
  const sym = settings.currencySymbol || 'AU$';
  return `${sym}${normalizePriceNumber(rawPrice)}`;
}

function toAbsoluteUrl(urlOrPath: string, origin: string): string {
  const cleaned = sanitizeMediaUrl(urlOrPath, 'image');
  if (!cleaned) return `${origin}/og-image.jpg`;
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    return cleaned;
  }
  if (cleaned.startsWith('data:')) {
    return `${origin}/og-image.jpg`;
  }
  return `${origin}${cleaned.startsWith('/') ? '' : '/'}${cleaned}`;
}

function ssrCategoryLabel(category: ProductCategory): string {
  if (category === 'sun_catcher') return 'Crystal Sun Catcher';
  if (category === 'dream_catcher') return 'Dream Catcher / Macrame';
  return 'Custom Order';
}

export function buildSsrProducts(
  resolveAssetUrl: (assetPath: string) => string,
  persistedProducts?: Product[] | null,
): SsrProduct[] {
  const rawById = new Map<string, RawCatalogProduct>();
  for (const raw of CATALOG_RAW_PRODUCTS) {
    rawById.set(raw.id, raw);
  }

  const baseList: Array<Partial<Product> & { imageAsset?: string }> =
    Array.isArray(persistedProducts) && persistedProducts.length > 0
      ? persistedProducts
      : CATALOG_RAW_PRODUCTS;

  return baseList.map((item) => {
    const rawMatch = item.id ? rawById.get(item.id) : undefined;
    const assetPath = item.imageAsset || rawMatch?.imageAsset || '';
    const rawImg = String(item.imageUrl || '').trim();
    const resolvedImage =
      sanitizeMediaUrl(
        rawImg && !rawImg.startsWith('data:') && !rawImg.includes('/src/assets/')
          ? rawImg
          : assetPath
            ? resolveAssetUrl(assetPath)
            : rawImg,
        'image',
      ) || '/og-image.jpg';

    const name = String(item.name || rawMatch?.name || 'Handmade Piece').trim();
    const id = String(item.id || rawMatch?.id || 'piece').trim();
    const slug = getProductSlug({ id, slug: item.slug, name });

    const extraPhotos = Array.isArray(item.windowLightPhotos)
      ? item.windowLightPhotos
          .map((u) => sanitizeMediaUrl(u, 'image'))
          .filter((u) => u && !u.startsWith('data:'))
      : [];

    return {
      id,
      slug,
      name,
      category: (item.category || rawMatch?.category || 'dream_catcher') as ProductCategory,
      colours: String(item.colours || rawMatch?.colours || '').trim(),
      size: String(item.size || rawMatch?.size || '').trim(),
      materials: String(item.materials || rawMatch?.materials || '').trim(),
      details: String(item.details || rawMatch?.details || '').trim(),
      whatsIncluded: String(item.whatsIncluded || rawMatch?.whatsIncluded || '').trim(),
      care: String(item.care || rawMatch?.care || '').trim(),
      dispatchTime: String(
        item.dispatchTime || rawMatch?.dispatchTime || DEFAULT_PERTH_DISPATCH_TEXT,
      ).trim(),
      imageUrl: resolvedImage,
      imageAltText: String(
        item.imageAltText || rawMatch?.imageAltText || `${name} — handmade in Perth, WA`,
      ).trim(),
      windowLightPhotos: extraPhotos,
      sunlightVideoUrl: sanitizeMediaUrl(item.sunlightVideoUrl, 'video'),
      priceAUD: getNumericAudPrice({
        price: String(item.price ?? rawMatch?.price ?? '49.00').trim(),
        priceAUD: item.priceAUD ?? rawMatch?.priceAUD,
      }),
      price: String(item.price ?? rawMatch?.price ?? '49.00').trim(),
      inStock: item.inStock !== false,
      stockCount:
        typeof item.stockCount === 'number' && Number.isFinite(item.stockCount)
          ? Math.max(0, Math.floor(item.stockCount))
          : item.inStock === false
            ? 0
            : (rawMatch?.stockCount ?? 1),
      featured: Boolean(item.featured ?? rawMatch?.featured),
      tags: deriveProductAestheticTags({
        name,
        category: item.category || rawMatch?.category || 'dream_catcher',
        colours: String(item.colours || rawMatch?.colours || '').trim(),
        materials: String(item.materials || rawMatch?.materials || '').trim(),
        details: String(item.details || rawMatch?.details || '').trim(),
        price: String(item.price ?? rawMatch?.price ?? '49.00').trim(),
        priceAUD: item.priceAUD ?? rawMatch?.priceAUD,
        isCrystalGem: item.isCrystalGem ?? rawMatch?.isCrystalGem,
        colorTags: item.colorTags ?? rawMatch?.colorTags,
        colourTags: item.colourTags ?? rawMatch?.colourTags,
      }),
    };
  });
}

function stripDefaultSeoHead(html: string): string {
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/gi, '')
    .replace(/<meta\s+name="robots"[^>]*>/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:[^"]*"[^>]*>/gi, '')
    .replace(/<meta\s+property="product:[^"]*"[^>]*>/gi, '')
    .replace(/<meta\s+name="twitter:[^"]*"[^>]*>/gi, '')
    .replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gi, '');
}

function injectHeadAndRoot(
  templateHtml: string,
  headTags: string,
  rootInnerHtml: string,
): string {
  const cleaned = stripDefaultSeoHead(templateHtml).replace(
    /<noscript>[\s\S]*?<\/noscript>/gi,
    '',
  );
  const withHead = cleaned.replace('</head>', `${headTags}\n  </head>`);
  const markedRoot = `<div id="root"><!--SSR_ROOT_START-->${rootInnerHtml}<!--SSR_ROOT_END--></div>`;
  if (/<!--SSR_ROOT_START-->[\s\S]*?<!--SSR_ROOT_END-->/.test(withHead)) {
    return withHead.replace(
      /<div\s+id="root">\s*<!--SSR_ROOT_START-->[\s\S]*?<!--SSR_ROOT_END-->\s*<\/div>/i,
      markedRoot,
    );
  }
  return withHead.replace(/<div\s+id="root">\s*<\/div>/i, markedRoot);
}

export function renderPreRenderedHomeHtml(
  templateHtml: string,
  products: SsrProduct[],
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
): string {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const title = "Tam's Dream World — Handmade Sun Catchers & Dream Catchers";
  const description =
    'Handmade crystal sun catchers, dream catchers, and macrame wall hangings by Tamra in Perth, WA. Ready-made pieces dispatch in 1–3 business days.';

  const storeSchema = {
    '@context': 'https://schema.org',
    '@type': ['Store', 'LocalBusiness'],
    name: "Tam's Dream World",
    alternateName: ['tamsdreamworld', domain, "Tamra's Dream World"],
    url: `${origin}/`,
    logo: `${origin}/og-image.jpg`,
    image: `${origin}/og-image.jpg`,
    description,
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

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: PERTH_FAQ_ITEMS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: "Tam's Dream World Handmade Collection",
    numberOfItems: products.length,
    itemListElement: products.map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${origin}/product/${p.slug}`,
      name: p.name,
    })),
  };

  const headTags = `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${origin}/" />
    <link rel="alternate" type="application/rss+xml" title="Tam's Dream World Product Feed" href="${origin}/feed.xml" />
    <meta property="og:site_name" content="Tam's Dream World" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${origin}/" />
    <meta property="og:image" content="${origin}/og-image.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${origin}/og-image.jpg" />
    <script type="application/ld+json">${serializeJsonLd(storeSchema)}</script>
    <script type="application/ld+json">${serializeJsonLd(faqSchema)}</script>
    <script type="application/ld+json">${serializeJsonLd(itemListSchema)}</script>`;

  const cardsHtml = products
    .map((p) => {
      const priceLabel = formatAudDisplay(p.price, settings);
      const stockLabel =
        p.inStock && p.stockCount > 0
          ? `Handmade — ${p.stockCount} Available`
          : 'Sold Out';
      return `<article style="border:1px solid rgba(255,255,255,0.14);border-radius:18px;padding:14px;background:#100626;">
        <a href="/product/${escapeHtml(p.slug)}" style="color:#ffffff;text-decoration:none;display:block;">
          <img src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.imageAltText)}" loading="lazy" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px;" />
          <h3 style="margin:10px 0 4px;font-size:16px;font-weight:800;">${escapeHtml(p.name)}</h3>
        </a>
        <p style="margin:0 0 4px;color:#FFD166;font-weight:800;">${escapeHtml(priceLabel)} AUD · <span style="color:#00FF9D;font-size:12px;">${escapeHtml(stockLabel)}</span></p>
        <p style="margin:0 0 4px;font-size:13px;color:#7CF2C0;">${escapeHtml(ssrCategoryLabel(p.category))} · ${escapeHtml(p.size)}</p>
        <p style="margin:0 0 6px;font-size:13px;color:#E9D5FF;">${escapeHtml(p.details)}</p>
        <p style="margin:0;font-size:12px;color:#00D4FF;">Handmade in Perth, WA • 1–3 Business Day Dispatch</p>
      </article>`;
    })
    .join('\n');

  const collectionLinksHtml = SEO_COLLECTIONS.map(
    (c) =>
      `<a href="/${escapeHtml(c.slug)}" style="color:#00D4FF;margin-right:14px;display:inline-block;margin-bottom:6px;">${escapeHtml(c.navLabel)}</a>`,
  ).join('\n');

  const rootHtml = `<main style="max-width:1160px;margin:0 auto;padding:24px 16px;font-family:sans-serif;color:#ffffff;">
      <header style="margin-bottom:24px;">
        <nav aria-label="Main navigation" style="display:flex;flex-wrap:wrap;gap:14px;margin-bottom:16px;font-size:14px;font-weight:700;">
          <a href="/" style="color:#00D4FF;">Shop All (${products.length})</a>
          <a href="/custom" style="color:#FF6FB5;">Custom Orders (From AU$45)</a>
          <a href="/about" style="color:#FFD166;">About Tamra</a>
          <a href="/contact" style="color:#7CF2C0;">Email Tamra</a>
        </nav>
        <h1 style="font-size:32px;font-weight:900;margin:0 0 10px;">Tam's Dream World — Handmade in Perth, WA</h1>
        <p style="margin:0;max-width:720px;color:#E9D5FF;line-height:1.5;">${escapeHtml(description)}</p>
      </header>
      <section aria-label="Handmade Product Catalogue" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;">
        ${cardsHtml}
      </section>
      <footer style="margin-top:36px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.14);">
        <nav aria-label="Interactive tools and Perth decor guides" style="font-size:13px;margin-bottom:14px;">
          <a href="/visualizer" style="color:#FF6FB5;margin-right:14px;">Room Wall Visualizer</a>
          <a href="/meanings" style="color:#FF6FB5;margin-right:14px;">Crystal &amp; Colour Meanings</a>
          <a href="/hint" style="color:#FF6FB5;margin-right:14px;">Drop a Gift Hint &amp; Custom Builder</a>
          <a href="/guides" style="color:#FF6FB5;margin-right:14px;">Perth Decor Guides</a>
        </nav>
        <h2 style="font-size:16px;margin:0 0 10px;color:#7CF2C0;">Popular Perth Gift &amp; Decor Collections</h2>
        <nav aria-label="Gift and decor collections" style="font-size:13px;">${collectionLinksHtml}</nav>
      </footer>
    </main>`;

  return injectHeadAndRoot(templateHtml, headTags, rootHtml);
}

export function renderPreRenderedProductHtml(
  templateHtml: string,
  product: SsrProduct,
  allProducts: SsrProduct[],
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
): string {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const productUrl = `${origin}/product/${product.slug}`;
  const priceNumber = normalizePriceNumber(product.price);
  const priceLabel = formatAudDisplay(product.price, settings);
  const ogImage = toAbsoluteUrl(product.imageUrl, origin);
  const extraAbsImages = product.windowLightPhotos.map((u) =>
    toAbsoluteUrl(u, origin),
  );
  const allProductImages = Array.from(new Set([ogImage, ...extraAbsImages]));

  const title = `${product.name} — ${priceLabel} | Tam's Dream World`;
  const rawDescription = `${product.name} (${priceLabel} AUD). Handmade by Tamra in Perth, WA. Size: ${product.size}. Materials: ${product.materials}. ${product.dispatchTime}`;
  const description = rawDescription.slice(0, 160);

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.id,
    url: productUrl,
    image: allProductImages,
    description: `${product.details} Size: ${product.size}. Materials: ${product.materials}. ${product.dispatchTime}`,
    material: product.materials,
    color: product.colours,
    brand: {
      '@type': 'Brand',
      name: "Tam's Dream World",
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'AUD',
      price: priceNumber,
      availability: product.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      areaServed: {
        '@type': 'Country',
        name: 'Australia',
      },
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

  const headTags = `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(productUrl)}" />
    <meta property="og:site_name" content="Tam's Dream World" />
    <meta property="og:type" content="product" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(productUrl)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:alt" content="${escapeHtml(product.imageAltText)}" />
    <meta property="product:price:amount" content="${escapeHtml(priceNumber)}" />
    <meta property="product:price:currency" content="AUD" />
    <meta property="og:availability" content="${product.inStock ? 'instock' : 'out of stock'}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <script type="application/ld+json">${serializeJsonLd(productSchema)}</script>`;

  const related = allProducts
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  const videoMarkup = product.sunlightVideoUrl
    ? `<video src="${escapeHtml(product.sunlightVideoUrl)}" poster="${escapeHtml(product.imageUrl)}" autoplay loop muted playsinline style="width:100%;max-width:420px;border-radius:14px;margin-top:12px;"></video>`
    : '';

  const relatedMarkup = related
    .map(
      (r) =>
        `<a href="/product/${escapeHtml(r.slug)}" style="color:#00D4FF;display:block;margin:6px 0;">${escapeHtml(r.name)} — ${escapeHtml(formatAudDisplay(r.price, settings))}</a>`,
    )
    .join('\n');

  const rootHtml = `<main style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:sans-serif;color:#ffffff;">
      <nav aria-label="Breadcrumb" style="margin-bottom:16px;font-size:14px;">
        <a href="/" style="color:#00D4FF;">Home</a> /
        <span>${escapeHtml(ssrCategoryLabel(product.category))}</span> /
        <span>${escapeHtml(product.name)}</span>
      </nav>
      <article style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px;">
        <div>
          <img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.imageAltText)}" style="width:100%;border-radius:18px;object-fit:cover;" />
          ${videoMarkup}
        </div>
        <div>
          <p style="color:#00FF9D;font-weight:700;text-transform:uppercase;margin:0 0 6px;">${escapeHtml(ssrCategoryLabel(product.category))} · ${product.inStock && product.stockCount > 0 ? `Handmade — ${product.stockCount} Available` : 'Sold Out'}</p>
          <h1 style="font-size:28px;font-weight:900;margin:0 0 10px;">${escapeHtml(product.name)}</h1>
          <p style="font-size:26px;font-weight:900;color:#FFD166;margin:0 0 10px;">${escapeHtml(priceLabel)} AUD</p>
          <p style="margin:0 0 10px;font-size:13px;color:#7CF2C0;">Handmade in Perth, WA • 1–3 Business Day Dispatch • Tracked Australia-Wide Shipping (Free over AU$80)</p>
          <p style="margin:0 0 8px;"><strong>Dispatch &amp; Shipping:</strong> ${escapeHtml(product.dispatchTime)}</p>
          <p style="margin:0 0 8px;"><strong>Dimensions:</strong> ${escapeHtml(product.size)}</p>
          <p style="margin:0 0 8px;"><strong>Materials:</strong> ${escapeHtml(product.materials)}</p>
          <p style="margin:0 0 12px;"><strong>Colours:</strong> ${escapeHtml(product.colours)}</p>
          <p style="line-height:1.55;color:#E9D5FF;margin:0 0 14px;">${escapeHtml(product.details)}</p>
          ${product.whatsIncluded ? `<p style="margin:0 0 8px;"><strong>What's Included:</strong> ${escapeHtml(product.whatsIncluded)}</p>` : ''}
          ${product.care ? `<p style="margin:0 0 12px;"><strong>Care:</strong> ${escapeHtml(product.care)}</p>` : ''}
          <p style="font-size:12px;color:#FFD166;margin:0 0 16px;"><strong>Safety &amp; Nursery Notice:</strong> Decorative wall/window hanging only — not a toy. Contains small beads and cords; hang securely out of reach of babies and young children.</p>
          <p style="margin:0 0 12px;"><a href="/" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#FFC439;color:#003087;font-weight:800;text-decoration:none;">Buy Now with PayPal · ${escapeHtml(priceLabel)}</a></p>
          <p><a href="/custom" style="color:#7CF2C0;">Or order a custom piece made in your colours (From AU$45)</a></p>
        </div>
      </article>
      ${related.length > 0 ? `<section style="margin-top:32px;"><h2>More Handmade Pieces</h2>${relatedMarkup}</section>` : ''}
    </main>`;

  return injectHeadAndRoot(templateHtml, headTags, rootHtml);
}

export function renderNoIndexPromoHelperHtml(templateHtml: string): string {
  const headTags = `    <title>Social Caption Helper | Tam's Dream World</title>
    <meta name="description" content="Internal social caption generator for Tam's Dream World." />
    <meta name="robots" content="noindex, nofollow" />`;

  const rootHtml = `<main style="max-width:720px;margin:0 auto;padding:32px 16px;font-family:sans-serif;color:#ffffff;">
      <h1 style="font-size:24px;font-weight:800;margin:0 0 8px;">Social Caption Helper</h1>
      <p style="color:#E9D5FF;">Loading product catalog tools...</p>
    </main>`;

  return injectHeadAndRoot(templateHtml, headTags, rootHtml);
}

export function renderPreRenderedFinderHtml(
  templateHtml: string,
  products: SsrProduct[],
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
): string {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const canonicalUrl = `${origin}/finder`;
  const title = "Find Your Dream Piece – Gift & Room Finder | Tam's Dream World";
  const description =
    'Answer 3 quick questions to match handmade Perth crystal sun catchers and boho dream catchers to your room vibe, colour palette, and gift recipient.';

  const headTags = `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:site_name" content="Tam's Dream World" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(`${origin}/og-image.jpg`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(`${origin}/og-image.jpg`)}" />`;

  const featuredMarkup = products
    .slice(0, 6)
    .map(
      (p) =>
        `<li><a href="/product/${escapeHtml(p.slug)}" style="color:#00D4FF;">${escapeHtml(p.name)} — ${escapeHtml(formatAudDisplay(p.price, settings))}</a></li>`,
    )
    .join('\n');

  const rootHtml = `<main style="max-width:860px;margin:0 auto;padding:32px 16px;font-family:sans-serif;color:#ffffff;">
      <nav aria-label="Breadcrumb" style="margin-bottom:14px;font-size:14px;">
        <a href="/" style="color:#00D4FF;">Home</a> / <span>Find Your Dream Piece</span>
      </nav>
      <h1 style="font-size:32px;font-weight:900;margin:0 0 10px;">Find Your Dream Piece — Gift &amp; Room Finder</h1>
      <p style="color:#E9D5FF;line-height:1.6;margin:0 0 18px;">${escapeHtml(description)}</p>
      <h2 style="font-size:18px;margin:0 0 10px;color:#7CF2C0;">Popular Handmade Recommendations from Perth, WA</h2>
      <ul style="line-height:1.8;padding-left:20px;">${featuredMarkup}</ul>
      <p style="margin-top:20px;"><a href="/" style="color:#7CF2C0;">Browse all ${products.length} handmade sun catchers &amp; dream catchers</a></p>
    </main>`;

  return injectHeadAndRoot(templateHtml, headTags, rootHtml);
}

export function renderPreRenderedVisualizerHtml(
  templateHtml: string,
  products: SsrProduct[],
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
): string {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const canonicalUrl = `${origin}/visualizer`;
  const title = "Interactive Room Wall Visualizer (32cm–80cm) | Tam's Dream World";
  const description =
    'Preview all 48 handmade Perth dream catchers and crystal sun catchers on 4 sunlit Australian room walls or upload your own wall photo at true 32cm–80cm scale.';
  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: "Tam's Dream World Interactive Room Wall Visualizer",
    url: canonicalUrl,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'All',
    description,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'AUD' },
  };
  const headTags = `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:site_name" content="Tam's Dream World" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(`${origin}/og-image.jpg`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(`${origin}/og-image.jpg`)}" />
    <script type="application/ld+json">${serializeJsonLd(webAppSchema)}</script>`;

  const rootHtml = `<main style="max-width:960px;margin:0 auto;padding:32px 16px;font-family:sans-serif;color:#ffffff;">
      <nav aria-label="Breadcrumb" style="margin-bottom:14px;font-size:14px;"><a href="/" style="color:#00D4FF;">Home</a> / <span>Room Wall Visualizer</span></nav>
      <h1 style="font-size:32px;font-weight:900;margin:0 0 10px;">Room Wall &amp; Window Visualizer</h1>
      <p style="color:#E9D5FF;line-height:1.6;">${escapeHtml(description)}</p>
      <p style="margin-top:16px;color:#7CF2C0;">Choose from 4 curated room backdrops (Sunlit Bedroom Window, Linen Bedhead Wall, Pastel Nursery Nook, Earthy Boho Lounge) or upload your own wall photo to preview any of ${products.length} handmade pieces.</p>
    </main>`;

  return injectHeadAndRoot(templateHtml, headTags, rootHtml);
}

export function renderPreRenderedMeaningsHtml(
  templateHtml: string,
  products: SsrProduct[],
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
): string {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const canonicalUrl = `${origin}/meanings`;
  const title = "Crystal, Colour & Dreamcatcher Symbol Meaning Guide | Tam's Dream World";
  const description =
    'Searchable guide to K9 crystal prisms, raw amethyst, rose quartz, agate slices, copper Tree of Life, moons, owls, and dreamcatcher colour meanings with matching Perth handmade pieces.';
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Crystal, Colour & Symbol Meaning Guide',
    url: canonicalUrl,
    description,
  };
  const headTags = `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:site_name" content="Tam's Dream World" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(`${origin}/og-image.jpg`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(`${origin}/og-image.jpg`)}" />
    <script type="application/ld+json">${serializeJsonLd(schema)}</script>`;

  const meaningsMarkup = MEANING_ENTRIES.map(
    (m) =>
      `<article style="margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.12);">
        <h2 style="font-size:20px;margin:0 0 6px;">${escapeHtml(m.title)}</h2>
        <p style="margin:0 0 6px;color:#E9D5FF;">${escapeHtml(m.symbolism)}</p>
        <p style="margin:0;font-size:13px;color:#7CF2C0;"><strong>Best Placement:</strong> ${escapeHtml(m.bestPlacement)}</p>
      </article>`,
  ).join('\n');

  const rootHtml = `<main style="max-width:960px;margin:0 auto;padding:32px 16px;font-family:sans-serif;color:#ffffff;">
      <nav aria-label="Breadcrumb" style="margin-bottom:14px;font-size:14px;"><a href="/" style="color:#00D4FF;">Home</a> / <span>Crystal &amp; Colour Meanings</span></nav>
      <h1 style="font-size:32px;font-weight:900;margin:0 0 12px;">Crystal, Colour &amp; Symbol Meaning Guide</h1>
      <p style="color:#E9D5FF;line-height:1.6;margin:0 0 24px;">${escapeHtml(description)} Matching ${products.length} handmade pieces crafted in Perth, WA.</p>
      ${meaningsMarkup}
    </main>`;

  return injectHeadAndRoot(templateHtml, headTags, rootHtml);
}

export function renderPreRenderedHintHtml(
  templateHtml: string,
  products: SsrProduct[],
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
): string {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const canonicalUrl = `${origin}/hint`;
  const title = "Drop a Gift Hint & Custom Dream Piece Builder | Tam's Dream World";
  const description =
    'Send a shareable gift hint link for any of 48 handmade Perth pieces or configure a custom dream catcher or crystal sun catcher from AU$45.';
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: "Drop a Gift Hint & Custom Dream Piece Builder",
    url: canonicalUrl,
    applicationCategory: 'ShoppingApplication',
    operatingSystem: 'All',
    description,
    offers: { '@type': 'Offer', price: '45.00', priceCurrency: 'AUD' },
  };
  const headTags = `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:site_name" content="Tam's Dream World" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(`${origin}/og-image.jpg`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(`${origin}/og-image.jpg`)}" />
    <script type="application/ld+json">${serializeJsonLd(schema)}</script>`;

  const rootHtml = `<main style="max-width:960px;margin:0 auto;padding:32px 16px;font-family:sans-serif;color:#ffffff;">
      <nav aria-label="Breadcrumb" style="margin-bottom:14px;font-size:14px;"><a href="/" style="color:#00D4FF;">Home</a> / <span>Drop a Gift Hint &amp; Custom Builder</span></nav>
      <h1 style="font-size:32px;font-weight:900;margin:0 0 10px;">Drop a Gift Hint &amp; Custom Dream Piece Configurator</h1>
      <p style="color:#E9D5FF;line-height:1.6;">${escapeHtml(description)}</p>
      <p style="margin-top:14px;color:#7CF2C0;">Choose from ${products.length} ready-made pieces to generate a shareable hint link, or mix Frame Shape, Colour Palette, and Crystal Accent starting from AU$45.</p>
    </main>`;

  return injectHeadAndRoot(templateHtml, headTags, rootHtml);
}

export function renderPreRenderedGuidesIndexHtml(
  templateHtml: string,
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
): string {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const canonicalUrl = `${origin}/guides`;
  const title = "Perth & Australian Home Decor Guides | Tam's Dream World";
  const description =
    'Practical Australian styling guides for hanging crystal sun catchers, Perth housewarming gifts under AU$50, nursery wall safety, and dreamcatcher drop sizing.';
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: "Tam's Dream World Perth & Decor Guides",
    url: canonicalUrl,
    description,
    blogPost: SEO_GUIDES.map((g) => ({
      '@type': 'BlogPosting',
      headline: g.title,
      url: `${origin}/guides/${g.slug}`,
      datePublished: g.publishedDate,
    })),
  };
  const headTags = `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:site_name" content="Tam's Dream World" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(`${origin}/og-image.jpg`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(`${origin}/og-image.jpg`)}" />
    <script type="application/ld+json">${serializeJsonLd(schema)}</script>`;

  const articlesMarkup = SEO_GUIDES.map(
    (g) =>
      `<article style="margin-bottom:20px;padding-bottom:16px;border-bottom:1px solid rgba(255,255,255,0.12);">
        <h2 style="font-size:20px;margin:0 0 6px;"><a href="/guides/${escapeHtml(g.slug)}" style="color:#00D4FF;text-decoration:none;">${escapeHtml(g.title)}</a></h2>
        <p style="margin:0;color:#E9D5FF;">${escapeHtml(g.heroSummary)}</p>
      </article>`,
  ).join('\n');

  const rootHtml = `<main style="max-width:960px;margin:0 auto;padding:32px 16px;font-family:sans-serif;color:#ffffff;">
      <nav aria-label="Breadcrumb" style="margin-bottom:14px;font-size:14px;"><a href="/" style="color:#00D4FF;">Home</a> / <span>Perth &amp; Decor Guides</span></nav>
      <h1 style="font-size:32px;font-weight:900;margin:0 0 12px;">Perth &amp; Australian Decor Guides</h1>
      <p style="color:#E9D5FF;line-height:1.6;margin:0 0 24px;">${escapeHtml(description)}</p>
      ${articlesMarkup}
    </main>`;

  return injectHeadAndRoot(templateHtml, headTags, rootHtml);
}

export function renderPreRenderedGuideArticleHtml(
  templateHtml: string,
  guide: SeoGuideArticle,
  products: SsrProduct[],
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
): string {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const canonicalUrl = `${origin}/guides/${guide.slug}`;
  const ogImage = `${origin}/og-image.jpg`;

  const articleSchema = {
    '@context': 'https://schema.org',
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
  };
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: guide.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };

  const headTags = `    <title>${escapeHtml(guide.metaTitle)}</title>
    <meta name="description" content="${escapeHtml(guide.metaDescription.slice(0, 160))}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:site_name" content="Tam's Dream World" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${escapeHtml(guide.metaTitle)}" />
    <meta property="og:description" content="${escapeHtml(guide.metaDescription)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(guide.metaTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(guide.metaDescription)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <script type="application/ld+json">${serializeJsonLd(articleSchema)}</script>
    <script type="application/ld+json">${serializeJsonLd(faqSchema)}</script>`;

  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const featuredLinks = guide.recommendedSlugs
    .map((slug) => bySlug.get(slug))
    .filter((p): p is SsrProduct => Boolean(p))
    .map(
      (p) =>
        `<li><a href="/product/${escapeHtml(p.slug)}" style="color:#00D4FF;">${escapeHtml(p.name)} — ${escapeHtml(formatAudDisplay(p.price, settings))} (${escapeHtml(p.size)})</a></li>`,
    )
    .join('\n');

  const bodySections = guide.sections
    .map(
      (sec) => `<section style="margin-bottom:22px;">
        <h2 style="font-size:22px;margin:0 0 8px;">${escapeHtml(sec.heading)}</h2>
        ${sec.paragraphs.map((p) => `<p style="color:#E9D5FF;line-height:1.65;margin:0 0 10px;">${escapeHtml(p)}</p>`).join('\n')}
        ${sec.bullets ? `<ul style="color:#E9D5FF;line-height:1.65;padding-left:20px;">${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
      </section>`,
    )
    .join('\n');

  const rootHtml = `<main style="max-width:860px;margin:0 auto;padding:32px 16px;font-family:sans-serif;color:#ffffff;">
      <nav aria-label="Breadcrumb" style="margin-bottom:14px;font-size:14px;">
        <a href="/" style="color:#00D4FF;">Home</a> / <a href="/guides" style="color:#00D4FF;">Guides</a> / <span>${escapeHtml(guide.shortTitle)}</span>
      </nav>
      <article>
        <h1 style="font-size:32px;font-weight:900;margin:0 0 12px;">${escapeHtml(guide.title)}</h1>
        <p style="color:#7CF2C0;line-height:1.6;margin:0 0 24px;">${escapeHtml(guide.heroSummary)}</p>
        ${bodySections}
        ${featuredLinks ? `<section style="margin-top:26px;"><h2>Featured Handmade Pieces</h2><ul style="line-height:1.8;padding-left:20px;">${featuredLinks}</ul></section>` : ''}
      </article>
    </main>`;

  return injectHeadAndRoot(templateHtml, headTags, rootHtml);
}

export function renderPreRenderedCollectionHtml(
  templateHtml: string,
  collection: SeoCollectionConfig,
  matchingProducts: SsrProduct[],
  allCollections: SeoCollectionConfig[] = SEO_COLLECTIONS,
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
): string {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const canonicalUrl = `${origin}/${collection.slug}`;
  const leadImage = matchingProducts[0]
    ? toAbsoluteUrl(matchingProducts[0].imageUrl, origin)
    : `${origin}/og-image.jpg`;

  const localBusinessSchema = {
    '@context': 'https://schema.org',
    '@type': ['Store', 'LocalBusiness'],
    name: "Tam's Dream World",
    url: `${origin}/`,
    image: `${origin}/og-image.jpg`,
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

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: collection.h1,
    description: collection.metaDescription,
    url: canonicalUrl,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: matchingProducts.length,
      itemListElement: matchingProducts.map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${origin}/product/${p.slug}`,
        name: p.name,
      })),
    },
  };

  const headTags = `    <title>${escapeHtml(collection.metaTitle)}</title>
    <meta name="description" content="${escapeHtml(collection.metaDescription.slice(0, 160))}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:site_name" content="Tam's Dream World" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(collection.metaTitle)}" />
    <meta property="og:description" content="${escapeHtml(collection.metaDescription)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(leadImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(collection.metaTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(collection.metaDescription)}" />
    <meta name="twitter:image" content="${escapeHtml(leadImage)}" />
    <script type="application/ld+json">${serializeJsonLd(localBusinessSchema)}</script>
    <script type="application/ld+json">${serializeJsonLd(collectionSchema)}</script>`;

  const cardsHtml = matchingProducts
    .map((p) => {
      const priceLabel = formatAudDisplay(p.price, settings);
      return `<article style="border:1px solid rgba(255,255,255,0.14);border-radius:18px;padding:14px;background:#100626;">
        <a href="/product/${escapeHtml(p.slug)}" style="color:#ffffff;text-decoration:none;display:block;">
          <img src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.imageAltText)}" loading="lazy" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px;" />
          <h2 style="margin:10px 0 4px;font-size:16px;font-weight:800;">${escapeHtml(p.name)}</h2>
        </a>
        <p style="margin:0 0 4px;color:#FFD166;font-weight:800;">${escapeHtml(priceLabel)} AUD</p>
        <p style="margin:0 0 4px;font-size:13px;color:#7CF2C0;">${escapeHtml(p.size)}</p>
        <p style="margin:0;font-size:13px;color:#E9D5FF;">${escapeHtml(p.details)}</p>
      </article>`;
    })
    .join('\n');

  const otherLinksHtml = allCollections
    .filter((c) => c.slug !== collection.slug)
    .map(
      (c) =>
        `<a href="/${escapeHtml(c.slug)}" style="color:#00D4FF;margin-right:14px;display:inline-block;margin-bottom:6px;">${escapeHtml(c.navLabel)}</a>`,
    )
    .join('\n');

  const rootHtml = `<main style="max-width:1160px;margin:0 auto;padding:24px 16px;font-family:sans-serif;color:#ffffff;">
      <nav aria-label="Breadcrumb" style="margin-bottom:14px;font-size:14px;">
        <a href="/" style="color:#00D4FF;">Home</a> / <span>${escapeHtml(collection.navLabel)}</span>
      </nav>
      <header style="margin-bottom:24px;">
        <p style="margin:0 0 6px;color:#00FF9D;font-weight:700;text-transform:uppercase;font-size:12px;">${escapeHtml(collection.eyebrow)}</p>
        <h1 style="font-size:32px;font-weight:900;margin:0 0 10px;">${escapeHtml(collection.h1)}</h1>
        <p style="margin:0 0 8px;max-width:780px;color:#E9D5FF;line-height:1.55;">${escapeHtml(collection.intro)}</p>
        <p style="margin:0;font-size:13px;color:#7CF2C0;">${escapeHtml(collection.localNote)}</p>
      </header>
      <section aria-label="${escapeHtml(collection.h1)}" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;">
        ${cardsHtml}
      </section>
      <footer style="margin-top:36px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.14);">
        <h2 style="font-size:16px;margin:0 0 10px;color:#7CF2C0;">More Perth Gift &amp; Decor Collections</h2>
        <nav aria-label="Related collections" style="font-size:13px;">${otherLinksHtml}</nav>
      </footer>
    </main>`;

  return injectHeadAndRoot(templateHtml, headTags, rootHtml);
}

export interface StructuredCatalogItem {
  id: string;
  slug: string;
  url: string;
  title: string;
  name: string;
  priceAUD: number;
  price: string;
  currency: 'AUD';
  category: ProductCategory;
  categoryLabel: string;
  dimensions: string;
  materials: string;
  colours: string;
  description: string;
  imageUrl: string;
  absoluteImageUrl: string;
  imageAltText: string;
  inStock: boolean;
  stockCount: number;
  tags: AestheticTag[];
}

export function buildStructuredProductsJson(
  products: SsrProduct[],
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
): {
  store: string;
  domain: string;
  location: string;
  currency: 'AUD';
  generatedAt: string;
  totalProducts: number;
  products: StructuredCatalogItem[];
} {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;

  return {
    store: "Tam's Dream World",
    domain,
    location: 'Perth, WA, Australia',
    currency: 'AUD',
    generatedAt: new Date().toISOString(),
    totalProducts: products.length,
    products: products.map((p) => {
      const priceStr = normalizePriceNumber(p.price);
      return {
        id: p.id,
        slug: p.slug,
        url: `${origin}/product/${p.slug}`,
        title: p.name,
        name: p.name,
        priceAUD: Number(priceStr),
        price: priceStr,
        currency: 'AUD',
        category: p.category,
        categoryLabel: ssrCategoryLabel(p.category),
        dimensions: p.size,
        materials: p.materials,
        colours: p.colours,
        description: p.details,
        imageUrl: p.imageUrl,
        absoluteImageUrl: toAbsoluteUrl(p.imageUrl, origin),
        imageAltText: p.imageAltText,
        inStock: p.inStock && p.stockCount > 0,
        stockCount: p.stockCount,
        tags: p.tags,
      };
    }),
  };
}

export function escapeXml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapXml(
  originInput: string,
  productSlugs: Iterable<string>,
  lastmod: string = new Date().toISOString().slice(0, 10),
): string {
  const origin = originInput.replace(/\/+$/, '');
  const staticUrls: Array<{ loc: string; priority: string; changefreq: string }> = [
    { loc: `${origin}/`, priority: '1.0', changefreq: 'weekly' },
    { loc: `${origin}/finder`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${origin}/visualizer`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${origin}/meanings`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${origin}/hint`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${origin}/guides`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${origin}/custom`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${origin}/about`, priority: '0.7', changefreq: 'monthly' },
    { loc: `${origin}/contact`, priority: '0.7', changefreq: 'monthly' },
  ];

  const guideUrls = SEO_GUIDES.map((g) => ({
    loc: `${origin}/guides/${g.slug}`,
    priority: '0.85',
    changefreq: 'monthly',
  }));

  const collectionUrls = SEO_COLLECTIONS.map((c) => ({
    loc: `${origin}/${c.slug}`,
    priority: '0.9',
    changefreq: 'weekly',
  }));

  const uniqueProductSlugs = Array.from(new Set(productSlugs)).filter(Boolean);
  const productUrls = uniqueProductSlugs.map((slug) => ({
    loc: `${origin}/product/${slug}`,
    priority: '0.85',
    changefreq: 'weekly',
  }));

  const entries = [...staticUrls, ...guideUrls, ...collectionUrls, ...productUrls];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`,
    )
    .join('\n')}\n</urlset>\n`;

  return xml.trimStart();
}

function guessImageMimeType(url: string): string {
  const lower = url.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return 'image/webp';
}

export function buildRssFeedXml(
  products: SsrProduct[],
  settings: StoreSettings = DEFAULT_SSR_SETTINGS,
  getAssetByteLength?: (imageUrl: string) => number,
): string {
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const buildDate = new Date().toUTCString();

  const itemsXml = products
    .map((p, idx) => {
      const productUrl = `${origin}/product/${p.slug}`;
      const absImage = toAbsoluteUrl(p.imageUrl, origin);
      const priceStr = normalizePriceNumber(p.price);
      const priceDisplay = `AU$${priceStr}`;
      const byteLength = getAssetByteLength ? getAssetByteLength(p.imageUrl) : 48000;
      const mimeType = guessImageMimeType(absImage);
      // Stagger pubDate slightly (1 min apart) for clean deterministic ordering in RSS readers & Pinterest
      const itemDate = new Date(Date.now() - idx * 60_000).toUTCString();
      const desc = `${p.name} — ${priceDisplay} AUD. ${p.details} Dimensions: ${p.size}. Materials: ${p.materials}. Handmade by Tamra in Perth, WA with 1–3 business day tracked Australia-wide shipping.`;
      const categoriesXml = [ssrCategoryLabel(p.category), ...p.tags]
        .map((cat) => `      <category>${escapeXml(cat)}</category>`)
        .join('\n');

      return `    <item>
      <title>${escapeXml(`${p.name} — ${priceDisplay} AUD`)}</title>
      <link>${escapeXml(productUrl)}</link>
      <guid isPermaLink="true">${escapeXml(productUrl)}</guid>
      <pubDate>${itemDate}</pubDate>
      <description>${escapeXml(desc)}</description>
${categoriesXml}
      <enclosure url="${escapeXml(absImage)}" length="${Math.max(1024, byteLength)}" type="${mimeType}" />
      <media:content url="${escapeXml(absImage)}" medium="image" type="${mimeType}" />
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Tam&apos;s Dream World — Handmade Sun Catchers &amp; Dream Catchers (Perth, WA)</title>
    <link>${origin}/</link>
    <description>Handmade crystal sun catchers, dream catchers, and boho macrame wall hangings crafted by Tamra in Perth, Western Australia. Prices in AUD with tracked Australia-wide shipping.</description>
    <language>en-AU</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
    <atom:link href="${origin}/feed.xml" rel="self" type="application/rss+xml" />
    <image>
      <url>${origin}/og-image.jpg</url>
      <title>Tam&apos;s Dream World</title>
      <link>${origin}/</link>
    </image>
${itemsXml}
  </channel>
</rss>
`;
}


