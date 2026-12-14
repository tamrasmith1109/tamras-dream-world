import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildSsrProducts,
  DEFAULT_SSR_SETTINGS,
  escapeHtml,
  renderNoIndexPromoHelperHtml,
  renderPreRenderedHomeHtml,
  renderPreRenderedProductHtml,
} from '../src/utils/ssrHtml';
import type { Product, StoreSettings } from '../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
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

  // 2. Pre-render every product page (dist/product/<slug>.html -> served at /product/<slug> with HTTP 200)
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

  // 3. Pre-render unlisted /promo-helper with explicit noindex, nofollow
  const promoHelperHtml = renderNoIndexPromoHelperHtml(templateHtml);
  await fs.writeFile(
    path.join(DIST_DIR, 'promo-helper.html'),
    promoHelperHtml,
    'utf8',
  );

  // 4. Generate sitemap.xml (excluding /promo-helper) and robots.txt
  const domain = (settings.domain || 'tamsdreamworld.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const origin = `https://${domain}`;
  const today = new Date().toISOString().slice(0, 10);

  const staticUrls = [
    { loc: `${origin}/`, priority: '1.0', changefreq: 'weekly' },
    { loc: `${origin}/?category=dream_catcher`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${origin}/?category=sun_catcher`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${origin}/?category=crystal_gem`, priority: '0.85', changefreq: 'weekly' },
    { loc: `${origin}/custom`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${origin}/about`, priority: '0.7', changefreq: 'monthly' },
    { loc: `${origin}/contact`, priority: '0.7', changefreq: 'monthly' },
  ];

  const productUrls = Array.from(writtenSlugs).map((slug) => ({
    loc: `${origin}/product/${slug}`,
    priority: '0.85',
    changefreq: 'weekly',
  }));

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticUrls, ...productUrls]
  .map(
    (entry) => `  <url>
    <loc>${escapeHtml(entry.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;
  const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /promo-helper\n\nSitemap: ${origin}/sitemap.xml\n`;

  await fs.writeFile(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  await fs.writeFile(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');
  await fs.writeFile(path.join(ROOT_DIR, 'public', 'sitemap.xml'), sitemapXml, 'utf8');

  console.log(
    `Pre-rendered dist/index.html + ${writtenSlugs.size} product pages (/product/<slug>) + promo-helper (noindex) + sitemap.xml`,
  );
}

main().catch((err) => {
  console.error('Pre-render failed:', err);
  process.exit(1);
});
