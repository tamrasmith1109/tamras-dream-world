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

export const DEFAULT_SETTINGS: StoreSettings = {
  tamEmail: '',
  domain: 'tamsdreamworld.com',
  announcementText: "✦ TAM'S DREAM WORLD · HANDMADE IN PERTH, WA ✦",
  aboutStory: '',
  aboutPhotoUrl: '',
  logoUrl: '',
  enableRealPrices: true,
  currencySymbol: 'AU$',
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
  slug: getProductSlug(rest),
  imageUrl: FEATURED_IMAGE_MAP[imageAsset] || '',
}));

// Full 48-piece catalogue derived cleanly from catalogRaw.ts + Vite bundled assets
export const DEFAULT_PRODUCTS: Product[] = [
  ...DREAMCATCHER_PRODUCTS,
  ...FEATURED_PRODUCTS,
];

export const TESTIMONIALS = [
  {
    id: 't1',
    name: 'Chloe M.',
    location: 'Auckland, NZ',
    piece: 'Cosmic Crescent Sun Catcher',
    quote:
      'The second morning sunlight hit my bedroom window the whole wall filled with bright rainbows. Even prettier in person and wrapped up safely from Perth!',
    accent: 'pink' as const,
  },
  {
    id: 't2',
    name: 'Jasmine R.',
    location: 'Melbourne, AU',
    piece: 'Custom Neon Dream Catcher',
    quote:
      'I picked my exact bedroom colours on the custom order page and Tamra made the loveliest pink, blue, and gold piece I have ever owned.',
    accent: 'blue' as const,
  },
  {
    id: 't3',
    name: 'Tayla K.',
    location: 'Perth, WA',
    piece: 'Emerald Starlight Piece',
    quote:
      'Ordered one for my best friend’s birthday and quickly came back for another for my own room. You can see the care in every knot and bead.',
    accent: 'green' as const,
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
  if (category === 'sun_catcher') return 'Crystal Sun Catcher';
  if (category === 'dream_catcher') return 'Dream Catcher / Macrame';
  return 'Custom Order';
}
