import type { Product } from '../types';

export const DEFAULT_PERTH_DISPATCH_TEXT =
  'Made and ready in Perth, WA — packed and posted within 1–3 business days with tracking.';

export function slugifyText(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80);
}

export function getProductSlug(
  product: Pick<Product, 'id' | 'slug' | 'name'>,
): string {
  if (product.slug && product.slug.trim()) {
    return slugifyText(product.slug);
  }
  const primaryTitle = product.name.split('—')[0] || product.name;
  const titleSlug = slugifyText(primaryTitle);
  if (titleSlug) {
    return titleSlug;
  }
  return slugifyText(product.id) || 'handmade-piece';
}

function getLegacyPrefixedSlug(
  product: Pick<Product, 'id' | 'name'>,
): string {
  const cleanId = slugifyText(product.id);
  const primaryTitle = product.name.split('—')[0] || product.name;
  const titleSlug = slugifyText(primaryTitle);
  return cleanId && titleSlug ? `${cleanId}-${titleSlug}` : cleanId;
}

export function findProductBySlug<
  T extends Pick<Product, 'id' | 'slug' | 'name'>,
>(products: T[], slugOrId: string): T | undefined {
  const target = slugifyText(decodeURIComponent(slugOrId || ''));
  if (!target) return undefined;
  return products.find(
    (p) =>
      getProductSlug(p) === target ||
      getLegacyPrefixedSlug(p) === target ||
      slugifyText(p.id) === target ||
      (p.slug ? slugifyText(p.slug) === target : false),
  );
}

/**
 * Validates URLs for <img>, <video>, and <a> tags to allow only safe
 * HTTP(S), root-relative paths (e.g. /assets/...), or uploaded media data URLs.
 */
export function sanitizeMediaUrl(
  raw: unknown,
  kind: 'image' | 'video' = 'image',
): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('https://') || lower.startsWith('http://')) {
    return trimmed;
  }
  if (kind === 'image' && lower.startsWith('data:image/')) {
    return trimmed;
  }
  if (kind === 'video' && lower.startsWith('data:video/')) {
    return trimmed;
  }
  return '';
}
