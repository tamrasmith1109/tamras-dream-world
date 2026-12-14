import { getProductSlug, sanitizeMediaUrl } from './productSlug';
import type { Product, StoreSettings } from '../types';

type DomainOrSettings = string | Pick<StoreSettings, 'domain' | 'currencySymbol'> | undefined;

function extractDomain(input?: DomainOrSettings): string {
  if (!input) return 'tamsdreamworld.com';
  return typeof input === 'string' ? input : input.domain || 'tamsdreamworld.com';
}

function extractCurrency(input?: DomainOrSettings, fallback = 'AU$'): string {
  if (input && typeof input !== 'string' && input.currencySymbol) {
    return input.currencySymbol;
  }
  return fallback;
}

export function resolveSiteOrigin(domainOrSettings?: DomainOrSettings): string {
  const clean = extractDomain(domainOrSettings)
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  return `https://${clean}`;
}

export function buildProductShareUrl(
  product: Product,
  domainOrSettings?: DomainOrSettings,
): string {
  const origin = resolveSiteOrigin(domainOrSettings);
  return `${origin}/product/${getProductSlug(product)}`;
}

export function buildAbsoluteProductImageUrl(
  imageUrl: string,
  domainOrSettings?: DomainOrSettings,
): string {
  const origin = resolveSiteOrigin(domainOrSettings);
  const cleaned = sanitizeMediaUrl(imageUrl, 'image');
  if (!cleaned || cleaned.startsWith('data:')) return `${origin}/og-image.jpg`;
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    return cleaned;
  }
  return `${origin}${cleaned.startsWith('/') ? '' : '/'}${cleaned}`;
}

export function buildPinterestPinUrl(
  product: Product,
  domainOrSettings?: DomainOrSettings,
  currencySymbol?: string,
): string {
  const pageUrl = buildProductShareUrl(product, domainOrSettings);
  const mediaUrl = buildAbsoluteProductImageUrl(product.imageUrl, domainOrSettings);
  const sym = currencySymbol || extractCurrency(domainOrSettings, 'AU$');
  const priceText = product.price ? ` (${sym}${product.price})` : '';
  const description = `${product.name}${priceText} — Handmade in Perth, WA by Tam's Dream World · ${product.colours}`;
  const params = new URLSearchParams({
    url: pageUrl,
    media: mediaUrl,
    description,
  });
  return `https://www.pinterest.com/pin/create/button/?${params.toString()}`;
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy execCommand copy
  }

  try {
    if (typeof document === 'undefined') return false;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function shareOrCopyProductLink(
  product: Product,
  domainOrSettings?: DomainOrSettings,
): Promise<'shared' | 'copied' | 'failed'> {
  const url = buildProductShareUrl(product, domainOrSettings);
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({
        title: `${product.name} | Tam's Dream World`,
        text: `Check out this handmade piece from Perth, WA: ${product.name}`,
        url,
      });
      return 'shared';
    }
  } catch (err) {
    // If user cancelled native share dialog, do not overwrite clipboard
    if (err instanceof Error && err.name === 'AbortError') {
      return 'failed';
    }
  }

  const copied = await copyTextSafely(url);
  return copied ? 'copied' : 'failed';
}
