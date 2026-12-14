import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEO_GUIDES } from '../src/data/guidesData';
import {
  getProductsForCollection,
  SEO_COLLECTIONS,
} from '../src/data/seoCollections';
import {
  buildRssFeedXml,
  buildSitemapXml,
  buildSsrProducts,
  buildStructuredProductsJson,
  DEFAULT_SSR_SETTINGS,
  renderNoIndexPromoHelperHtml,
  renderPreRenderedCollectionHtml,
  renderPreRenderedFinderHtml,
  renderPreRenderedGuideArticleHtml,
  renderPreRenderedGuidesIndexHtml,
  renderPreRenderedHintHtml,
  renderPreRenderedHomeHtml,
  renderPreRenderedMeaningsHtml,
  renderPreRenderedProductHtml,
  renderPreRenderedVisualizerHtml,
} from '../src/utils/ssrHtml';
import type { Product, StoreSettings } from '../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');
const MANIFEST_PATH = path.join(DIST_DIR, '.vite', 'manifest.json');
const STORE_PATH = path.join(ROOT_DIR, '.data', 'store.json');

interface ViteManifestEntry {
  file: string;
}

async function readManifest(): Promise<Record<string, ViteManifestEntry>> {
  try {
    const raw = await fs.readFile(MANIFEST_PATH, 'utf8');
    return JSON.parse(raw) as Record<string, ViteManifestEntry>;
  } catch {
    return {};
  }
}

async function readOptionalStore(): Promise<{
  products: Product[] | null;
  settings: StoreSettings;
}> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as {
      products?: Product[] | null;
      settings?: Partial<StoreSettings> | null;
    };
    return {
      products: Array.isArray(parsed.products) ? parsed.products : null,
      settings: {
        ...DEFAULT_SSR_SETTINGS,
        ...(parsed.settings && typeof parsed.settings === 'object'
          ? parsed.settings
          : {}),
        // Never leak private studio email into static HTML templates
        tamEmail: '',
      },
    };
  } catch {
    return { products: null, settings: DEFAULT_SSR_SETTINGS };
  }
}

async function computeAssetSizeMap(
  imageUrls: string[],
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  for (const url of imageUrls) {
    if (!url || !url.startsWith('/')) continue;
    const rel = url.replace(/^\/+/, '');
    const candidate = path.resolve(DIST_DIR, rel);
    if (!candidate.startsWith(`${DIST_DIR}${path.sep}`)) continue;
    try {
      const stat = await fs.stat(candidate);
      if (stat.isFile() && stat.size > 0) {
        map.set(url, stat.size);
      }
    } catch {
      // Fallback size handled by buildRssFeedXml
    }
  }
  return map;
}

async function main() {
  const templateHtml = await fs.readFile(
    path.join(DIST_DIR, 'index.html'),
    'utf8',
  );
  const manifest = await readManifest();
  const { products: persistedProducts, settings } = await readOptionalStore();

  const resolveAssetUrl = (assetPath: string): string => {
    const clean = assetPath.replace(/^\/+/, '');
    const entry = manifest[clean];
    if (entry?.file) {
      return `/${entry.file.replace(/^\/+/, '')}`;
    }
    return `/${clean}`;
  };

  const ssrProducts = buildSsrProducts(resolveAssetUrl, persistedProducts);

  // 1. Pre-render Home page HTML
  const homeHtml = renderPreRenderedHomeHtml(templateHtml, ssrProducts, settings);
  await fs.writeFile(path.join(DIST_DIR, 'index.html'), homeHtml, 'utf8');

  // 2. Pre-render every product page (dist/product/<slug>.html -> Cloudflare serves /product/<slug> with HTTP 200)
  const productsOutBase = path.resolve(DIST_DIR, 'product');
  await fs.rm(productsOutBase, { recursive: true, force: true });
  await fs.mkdir(productsOutBase, { recursive: true });

  const writtenSlugs = new Set<string>();
  for (const product of ssrProducts) {
    if (!product.slug || writtenSlugs.has(product.slug)) continue;
    writtenSlugs.add(product.slug);

    const productFile = path.resolve(productsOutBase, `${product.slug}.html`);
    if (!productFile.startsWith(`${productsOutBase}${path.sep}`)) {
      throw new Error(`Refusing unsafe product slug path: ${product.slug}`);
    }
    const productHtml = renderPreRenderedProductHtml(
      templateHtml,
      product,
      ssrProducts,
      settings,
    );
    await fs.writeFile(productFile, productHtml, 'utf8');
  }

  // 3. Pre-render all 8 targeted SEO collection/gift landing pages (dist/<slug>.html -> Cloudflare serves /<slug> with HTTP 200)
  for (const collection of SEO_COLLECTIONS) {
    const matching = getProductsForCollection(ssrProducts, collection);
    const collectionHtml = renderPreRenderedCollectionHtml(
      templateHtml,
      collection,
      matching,
      SEO_COLLECTIONS,
      settings,
    );
    const outPath = path.resolve(DIST_DIR, `${collection.slug}.html`);
    if (!outPath.startsWith(`${DIST_DIR}${path.sep}`)) {
      throw new Error(`Refusing unsafe collection slug path: ${collection.slug}`);
    }
    await fs.writeFile(outPath, collectionHtml, 'utf8');
  }

  // 4. Pre-render /finder, interactive tools (/visualizer, /meanings, /hint), /guides hub + 4 articles, and unlisted /promo-helper
  await fs.writeFile(
    path.join(DIST_DIR, 'finder.html'),
    renderPreRenderedFinderHtml(templateHtml, ssrProducts, settings),
    'utf8',
  );
  await fs.writeFile(
    path.join(DIST_DIR, 'visualizer.html'),
    renderPreRenderedVisualizerHtml(templateHtml, ssrProducts, settings),
    'utf8',
  );
  await fs.writeFile(
    path.join(DIST_DIR, 'meanings.html'),
    renderPreRenderedMeaningsHtml(templateHtml, ssrProducts, settings),
    'utf8',
  );
  await fs.writeFile(
    path.join(DIST_DIR, 'hint.html'),
    renderPreRenderedHintHtml(templateHtml, ssrProducts, settings),
    'utf8',
  );
  await fs.writeFile(
    path.join(DIST_DIR, 'guides.html'),
    renderPreRenderedGuidesIndexHtml(templateHtml, settings),
    'utf8',
  );

  const guidesOutBase = path.resolve(DIST_DIR, 'guides');
  await fs.rm(guidesOutBase, { recursive: true, force: true });
  await fs.mkdir(guidesOutBase, { recursive: true });
  for (const guide of SEO_GUIDES) {
    const guideFile = path.resolve(guidesOutBase, `${guide.slug}.html`);
    if (!guideFile.startsWith(`${guidesOutBase}${path.sep}`)) {
      throw new Error(`Refusing unsafe guide slug path: ${guide.slug}`);
    }
    await fs.writeFile(
      guideFile,
      renderPreRenderedGuideArticleHtml(templateHtml, guide, ssrProducts, settings),
      'utf8',
    );
  }

  const promoHelperHtml = renderNoIndexPromoHelperHtml(templateHtml);
  await fs.writeFile(
    path.join(DIST_DIR, 'promo-helper.html'),
    promoHelperHtml,
    'utf8',
  );

  // 5. Generate structured products.json (all 48 products with slugs, AUD prices, dimensions, /assets/... URLs & tags)
  const structuredCatalog = buildStructuredProductsJson(ssrProducts, settings);
  const productsJsonString = `${JSON.stringify(structuredCatalog, null, 2)}\n`;
  await fs.writeFile(path.join(DIST_DIR, 'products.json'), productsJsonString, 'utf8');
  await fs.writeFile(path.join(PUBLIC_DIR, 'products.json'), productsJsonString, 'utf8');

  // 6. Generate valid RSS 2.0 feed.xml with <enclosure> image tags & AUD pricing for Pinterest Auto-Publish RSS
  const assetSizeMap = await computeAssetSizeMap(
    ssrProducts.map((p) => p.imageUrl),
  );
  const feedXml = buildRssFeedXml(
    ssrProducts,
    settings,
    (imageUrl) => assetSizeMap.get(imageUrl) ?? 48000,
  ).trimStart();
  if (!feedXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss ')) {
    throw new Error('Generated feed.xml failed XML declaration check.');
  }
  await fs.writeFile(path.join(DIST_DIR, 'feed.xml'), feedXml, 'utf8');
  await fs.writeFile(path.join(PUBLIC_DIR, 'feed.xml'), feedXml, 'utf8');

  // 7. Generate valid sitemap.xml (homepage + /finder + core pages + 8 collections + 48 products; excluding /promo-helper) & robots.txt
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const today = new Date().toISOString().slice(0, 10);

  const sitemapXml = buildSitemapXml(origin, writtenSlugs, today);
  if (
    !sitemapXml.startsWith(
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    )
  ) {
    throw new Error('Generated sitemap.xml failed strict XML header check.');
  }
  if (/&(?!amp;|lt;|gt;|quot;|apos;)/.test(sitemapXml)) {
    throw new Error('Generated sitemap.xml contains an unescaped ampersand.');
  }

  const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /promo-helper\n\nSitemap: ${origin}/sitemap.xml\n`;

  await fs.writeFile(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  await fs.writeFile(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');
  await fs.writeFile(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  await fs.writeFile(path.join(PUBLIC_DIR, 'robots.txt'), robotsTxt, 'utf8');

  // 8. Ensure Cloudflare Pages _headers and _redirects are always present and up to date in dist/
  for (const cfFile of ['_headers', '_redirects']) {
    const srcPath = path.join(PUBLIC_DIR, cfFile);
    const destPath = path.join(DIST_DIR, cfFile);
    try {
      await fs.copyFile(srcPath, destPath);
    } catch {
      // Optional file
    }
  }

  console.log(
    `Pre-rendered dist/index.html + /finder + /visualizer + /meanings + /hint + /guides (+${SEO_GUIDES.length} articles) + ${writtenSlugs.size} product pages + ${SEO_COLLECTIONS.length} SEO collections + products.json + feed.xml + sitemap.xml + robots.txt`,
  );
}

main().catch((err) => {
  console.error('Pre-render failed:', err);
  process.exit(1);
});
