import logoImg from '../assets/images/tamra_logo_1796997635634.webp';
import sunCosmicImg from '../assets/images/suncatcher_cosmic_crystal_1796997635247.webp';
import sunAuroraImg from '../assets/images/suncatcher_aurora_prism_1796997636496.webp';
import dreamMoonImg from '../assets/images/dreamcatcher_neon_moon_1796997637462.webp';
import dreamCrownImg from '../assets/images/dreamcatcher_galaxy_crown_1796997636455.webp';
import dreamStarlightImg from '../assets/images/dreamcatcher_emerald_starlight_1796997637114.webp';
import suncatcher14Img from '../assets/images/suncatcher_14_pink_drop.webp';
import suncatcher15Img from '../assets/images/suncatcher_15_blue_moon_dreamcatcher.webp';
import suncatcher16Img from '../assets/images/suncatcher_16_purple_tree_of_life.webp';
import suncatcher17Img from '../assets/images/suncatcher_17_purple_star_tree.webp';
import suncatcher18Img from '../assets/images/suncatcher_18_gold_mini_circle_star.webp';
import suncatcher19Img from '../assets/images/suncatcher_19_purple_lotus.webp';
import suncatcher20Img from '../assets/images/suncatcher_20_moon_sun_agate.webp';
import suncatcher21Img from '../assets/images/suncatcher_21_rainbow_tree_of_life.webp';
import suncatcher22Img from '../assets/images/suncatcher_22_blue_tree_of_life.webp';
import { CATALOG_RAW_PRODUCTS } from './catalogRaw';
import { DREAMCATCHER_PRODUCTS } from './dreamcatchersCatalog';
import { getProductSlug } from '../utils/productSlug';
import type { Product, StoreSettings } from '../types';

export const DEFAULT_LOGO_URL = logoImg;
export const FREE_SHIPPING_THRESHOLD_AUD = 80;
export const STANDARD_AU_SHIPPING_AUD = 9.95;
export const PUBLIC_CONTACT_EMAIL = 'hello@tamsdreamworld.com';

export const PERTH_TRUST_BANNER =
  'Handmade in Perth, WA • AU$9.95 Flat Tracked AU Shipping • Free Over AU$80 • 1–3 Day Dispatch';

export function calculateAuShipping(
  subtotalAUD: number,
  freeThreshold: number = FREE_SHIPPING_THRESHOLD_AUD,
): number {
  if (!Number.isFinite(subtotalAUD) || subtotalAUD <= 0) return 0;
  return subtotalAUD >= freeThreshold ? 0 : STANDARD_AU_SHIPPING_AUD;
}

export function resolvePublicContactEmail(tamEmail?: string): string {
  const cleaned = (tamEmail || '').trim();
  return cleaned || PUBLIC_CONTACT_EMAIL;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  tamEmail: '',
  domain: 'tamsdreamworld.com',
  announcementText: PERTH_TRUST_BANNER,
  aboutStory: '',
  aboutPhotoUrl: '',
  logoUrl: '',
  enableRealPrices: true,
  currencySymbol: 'AU$',
  freeShippingThresholdAUD: FREE_SHIPPING_THRESHOLD_AUD,
  businessAbn: '',
};

export function getCustomOrderPrice(size?: string): string {
  const s = (size || '').trim().toLowerCase();
  if (s.includes('small')) return '45.00';
  if (s.includes('large')) return '65.00';
  return '55.00';
}

const FEATURED_IMAGE_MAP: Record<string, string> = {
  'src/assets/images/suncatcher_14_pink_drop.webp': suncatcher14Img,
  'src/assets/images/suncatcher_15_blue_moon_dreamcatcher.webp': suncatcher15Img,
  'src/assets/images/suncatcher_16_purple_tree_of_life.webp': suncatcher16Img,
  'src/assets/images/suncatcher_17_purple_star_tree.webp': suncatcher17Img,
  'src/assets/images/suncatcher_18_gold_mini_circle_star.webp': suncatcher18Img,
  'src/assets/images/suncatcher_19_purple_lotus.webp': suncatcher19Img,
  'src/assets/images/suncatcher_20_moon_sun_agate.webp': suncatcher20Img,
  'src/assets/images/suncatcher_21_rainbow_tree_of_life.webp': suncatcher21Img,
  'src/assets/images/suncatcher_22_blue_tree_of_life.webp': suncatcher22Img,
  'src/assets/images/suncatcher_cosmic_crystal_1796997635247.webp': sunCosmicImg,
  'src/assets/images/suncatcher_aurora_prism_1796997636496.webp': sunAuroraImg,
  'src/assets/images/dreamcatcher_neon_moon_1796997637462.webp': dreamMoonImg,
  'src/assets/images/dreamcatcher_galaxy_crown_1796997636455.webp': dreamCrownImg,
  'src/assets/images/dreamcatcher_emerald_starlight_1796997637114.webp':
    dreamStarlightImg,
};

const FEATURED_PRODUCTS: Product[] = CATALOG_RAW_PRODUCTS.filter(
  (item) => !item.id.startsWith('DC-'),
).map(({ imageAsset, ...rest }) => ({
  ...rest,
  title: rest.title || rest.name,
  dimensions: rest.dimensions || rest.size,
  colorTags: rest.colorTags || rest.colourTags || [],
  priceAUD:
    typeof rest.priceAUD === 'number'
      ? rest.priceAUD
      : Number(rest.price) || 39,
  stockCount: rest.stockCount ?? (rest.inStock === false ? 0 : 1),
  slug: getProductSlug(rest),
  imageUrl: FEATURED_IMAGE_MAP[imageAsset] || '',
}));

// Full 48-piece catalogue derived cleanly from catalogRaw.ts + Vite bundled assets
export const DEFAULT_PRODUCTS: Product[] = [
  ...DREAMCATCHER_PRODUCTS,
  ...FEATURED_PRODUCTS,
];

export interface CustomerTestimonial {
  id: string;
  name: string;
  location: string;
  piece: string;
  category: 'sun_catcher' | 'dream_catcher' | 'custom';
  rating: 5;
  dateLabel: string;
  quote: string;
  accent: 'pink' | 'blue' | 'green';
}

export const TESTIMONIALS: CustomerTestimonial[] = [
  {
    id: 't1',
    name: 'Chloe M.',
    location: 'Fremantle, WA',
    piece: 'Cosmic Crescent K9 Crystal Suncatcher',
    category: 'sun_catcher',
    rating: 5,
    dateLabel: 'Verified Perth Buyer',
    quote:
      'The second morning sunlight hit my bedroom window the whole wall filled with crisp rainbows. Arrived in two days from Perth wrapped so safely!',
    accent: 'pink',
  },
  {
    id: 't2',
    name: 'Jasmine R.',
    location: 'Melbourne, VIC',
    piece: 'Custom Blush & Gold Dreamcatcher',
    category: 'custom',
    rating: 5,
    dateLabel: 'Verified AU Buyer',
    quote:
      'I picked my exact bedroom colours through the custom order form and Tamra crafted the loveliest rose, cream, and gold piece I have ever owned.',
    accent: 'blue',
  },
  {
    id: 't3',
    name: 'Tayla K.',
    location: 'Perth, WA',
    piece: 'Emerald Starlight Amethyst Dreamcatcher',
    category: 'dream_catcher',
    rating: 5,
    dateLabel: 'Verified Perth Buyer',
    quote:
      'Ordered one for my best friend’s birthday and came straight back for the Galaxy Crown for my own lounge. You can see the care in every knot and crystal.',
    accent: 'green',
  },
  {
    id: 't4',
    name: 'Bec H.',
    location: 'Joondalup, WA',
    piece: 'Rainbow Tree of Life Crystal Suncatcher',
    category: 'sun_catcher',
    rating: 5,
    dateLabel: 'Verified WA Buyer',
    quote:
      'Bought this as a housewarming gift for my sister — the copper wire tree work is immaculate and the K9 crystal drops cast dozens of rainbows across her kitchen.',
    accent: 'blue',
  },
  {
    id: 't5',
    name: 'Lauren S.',
    location: 'Brisbane, QLD',
    piece: 'Blush Pink Star Macrame Dreamcatcher',
    category: 'dream_catcher',
    rating: 5,
    dateLabel: 'Verified AU Buyer',
    quote:
      'Even prettier in person than in the photos. Packed in a sweet gift pouch with tracked Australia Post delivery straight to Brisbane.',
    accent: 'pink',
  },
  {
    id: 't6',
    name: 'Hannah D.',
    location: 'Adelaide, SA',
    piece: 'Purple Amethyst Lotus Suncatcher',
    category: 'sun_catcher',
    rating: 5,
    dateLabel: 'Verified AU Buyer',
    quote:
      'True amethyst chips and proper weighty crystal prisms — not flimsy plastic. Hung it in our sunroom and it makes me smile every afternoon.',
    accent: 'green',
  },
];

export function normalizeProductPrice(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const stripped = trimmed
    .replace(/^(NZ\$|AU\$|A\$|US\$|NZD|AUD|USD|\$|£|€)\s*/i, '')
    .replace(/,/g, '')
    .trim();
  if (!stripped) return '';
  if (/^\d+(\.\d+)?$/.test(stripped)) {
    const num = Number(stripped);
    if (Number.isFinite(num) && num > 0) {
      return num.toFixed(2);
    }
    return '';
  }
  return trimmed.slice(0, 40);
}

export function normalizeProductSchema(p: Product): Product {
  const cleanName = (p.name || p.title || 'Handmade Piece').trim();
  const cleanSize = (p.size || p.dimensions || '').trim();
  const cleanPriceStr = normalizeProductPrice(
    p.price || (typeof p.priceAUD === 'number' ? String(p.priceAUD) : ''),
  );
  const priceNum = Number(cleanPriceStr.replace(/[^0-9.]/g, ''));
  const resolvedPriceAUD =
    Number.isFinite(priceNum) && priceNum > 0
      ? Number(priceNum.toFixed(2))
      : typeof p.priceAUD === 'number' && p.priceAUD > 0
        ? Number(p.priceAUD.toFixed(2))
        : 45;
  const stockCount =
    typeof p.stockCount === 'number' && Number.isFinite(p.stockCount)
      ? Math.max(0, Math.floor(p.stockCount))
      : p.inStock === false
        ? 0
        : 1;
  const tags =
    p.colorTags && p.colorTags.length > 0
      ? p.colorTags
      : p.colourTags && p.colourTags.length > 0
        ? p.colourTags
        : [];

  return {
    ...p,
    title: cleanName,
    name: cleanName,
    dimensions: cleanSize,
    size: cleanSize,
    colorTags: tags,
    colourTags: p.colourTags && p.colourTags.length > 0 ? p.colourTags : tags,
    price: cleanPriceStr || resolvedPriceAUD.toFixed(2),
    priceAUD: resolvedPriceAUD,
    stockCount,
    inStock: stockCount > 0 && p.inStock !== false,
    slug: p.slug || getProductSlug({ id: p.id, name: cleanName }),
  };
}

export function formatProductPrice(
  price: string,
  settings: StoreSettings,
): { label: string; numeric: number | null; isComingSoon: boolean } {
  const cleaned = normalizeProductPrice(price);
  if (!settings.enableRealPrices || !cleaned) {
    return { label: 'Price Coming Soon', numeric: null, isComingSoon: true };
  }
  const num = Number(cleaned.replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) {
    return { label: cleaned, numeric: null, isComingSoon: false };
  }
  return {
    label: `${settings.currencySymbol || 'AU$'}${num.toFixed(2)}`,
    numeric: num,
    isComingSoon: false,
  };
}

export function categoryLabel(category: Product['category']): string {
  if (category === 'sun_catcher') return 'Sun Catcher';
  if (category === 'dream_catcher') return 'Dream Catcher';
  return 'Custom Order';
}
