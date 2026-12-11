import logoImg from '../assets/images/tamra_logo_1796997635634.jpg';
import sunCosmicImg from '../assets/images/suncatcher_cosmic_crystal_1796997635247.jpg';
import sunAuroraImg from '../assets/images/suncatcher_aurora_prism_1796997636496.jpg';
import dreamMoonImg from '../assets/images/dreamcatcher_neon_moon_1796997637462.jpg';
import dreamCrownImg from '../assets/images/dreamcatcher_galaxy_crown_1796997636455.jpg';
import dreamStarlightImg from '../assets/images/dreamcatcher_emerald_starlight_1796997637114.jpg';
import type { Product, StoreSettings } from '../types';

export const DEFAULT_LOGO_URL = logoImg;

export const DEFAULT_SETTINGS: StoreSettings = {
  tamEmail: '',
  domain: 'tamsdreamworld.com',
  announcementText: "✦ ENTER TAMRA'S DREAM WORLD ✦",
  aboutStory: '',
  aboutPhotoUrl: '',
  logoUrl: '',
  enableRealPrices: false,
  currencySymbol: '$',
};

// Default starter catalogue — ALL prices are intentionally blank ("Price Coming Soon")
export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'cosmic-crescent-suncatcher',
    name: 'Cosmic Crescent Rainbow Sun Catcher',
    category: 'sun_catcher',
    colours: 'Electric Blue, Hot Pink, Iridescent AB Crystal, Gold',
    size: 'Medium (Approx. 32cm drop)',
    materials: 'Faceted K9 prism crystals, glass beads, brass crescent moon & gold chain',
    details:
      'Hand-assembled window sun catcher designed to cast vivid rainbow prisms across your room all day. Finished with a hammered gold crescent moon charm and electric blue & hot pink glass accents.',
    imageUrl: sunCosmicImg,
    price: '',
    featured: true,
    inStock: true,
  },
  {
    id: 'aurora-prism-suncatcher',
    name: 'Aurora Glow Teardrop Sun Catcher',
    category: 'sun_catcher',
    colours: 'Neon Green, Electric Cyan, Rose Pink, Gold',
    size: 'Medium (Approx. 35cm drop)',
    materials: 'Emerald & aqua teardrop crystal prisms, rose quartz beads, gold star charms',
    details:
      'Triple-tier bohemian sun catcher featuring vibrant neon emerald and electric cyan crystal drops paired with soft pink quartz and celestial sun & moon metalwork.',
    imageUrl: sunAuroraImg,
    price: '',
    featured: true,
    inStock: true,
  },
  {
    id: 'neon-moon-dreamcatcher',
    name: 'Neon Moonlit Majesty Dream Catcher',
    category: 'dream_catcher',
    colours: 'Electric Blue, Hot Pink, Lavender, Mint Green, Gold',
    size: 'Medium (20cm moon hoop, 55cm total drop)',
    materials: 'Embossed gold crescent hoop, hand-woven silk thread, AB crystal, dyed feathers',
    details:
      'Hand-woven electric blue and hot pink web nestled inside a detailed gold crescent moon, anchored by a rainbow crystal centerpiece and soft cascading pastel & mint feathers.',
    imageUrl: dreamMoonImg,
    price: '',
    featured: true,
    inStock: true,
  },
  {
    id: 'galaxy-crown-dreamcatcher',
    name: 'Galaxy Crown Double-Hoop Dream Catcher',
    category: 'dream_catcher',
    colours: 'Hot Pink, Royal Purple, Turquoise Blue, Gold-Dipped',
    size: 'Large (25cm + 12cm hoops, 68cm total drop)',
    materials: 'Suede-wrapped double hoops, aura quartz point, gold-dipped & hot pink feathers',
    details:
      'Bold double-hoop statement dream catcher crafted with hot pink and deep royal purple wrap, luminous iridescent crystal points, and gold-dipped turquoise & pink plumes.',
    imageUrl: dreamCrownImg,
    price: '',
    featured: true,
    inStock: true,
  },
  {
    id: 'emerald-starlight-dreamcatcher',
    name: 'Emerald Starlight Amethyst Dream Catcher',
    category: 'dream_catcher',
    colours: 'Neon Green, Purple, Electric Blue, Hot Pink',
    size: 'Large (26cm hoop, 70cm total drop)',
    materials: 'Gold ring, raw amethyst cluster, iridescent teardrop crystal, satin ribbons & feathers',
    details:
      'One-of-a-kind cosmic statement piece featuring an electric neon green and violet hand-woven web, a genuine raw amethyst centerpiece, cascading ribbons, feathers, and gold star charms.',
    imageUrl: dreamStarlightImg,
    price: '',
    featured: true,
    inStock: true,
  },
];

export const TESTIMONIALS = [
  {
    id: 't1',
    name: 'Chloe M.',
    location: 'Auckland, NZ',
    piece: 'Cosmic Crescent Sun Catcher',
    quote:
      'The second morning sunlight hit my bedroom window the whole wall exploded in neon rainbows. Even more stunning in person and packaged like a gift!',
    accent: 'pink' as const,
  },
  {
    id: 't2',
    name: 'Jasmine R.',
    location: 'Melbourne, AU',
    piece: 'Custom Neon Dream Catcher',
    quote:
      'I told Tamra my exact bedroom colours and she created the dreamiest hot pink, electric blue and gold piece I have ever owned. Obsessed!',
    accent: 'blue' as const,
  },
  {
    id: 't3',
    name: 'Tayla K.',
    location: 'Los Angeles, US',
    piece: 'Emerald Starlight Piece',
    quote:
      'Bought one for my best friend’s birthday and immediately had to order one for myself. You can feel the love and detail in every single knot and crystal.',
    accent: 'green' as const,
  },
];

export function formatProductPrice(
  price: string,
  settings: StoreSettings,
): { label: string; numeric: number | null; isComingSoon: boolean } {
  const cleaned = (price || '').trim();
  if (!settings.enableRealPrices || !cleaned) {
    return { label: 'Price Coming Soon', numeric: null, isComingSoon: true };
  }
  const num = Number(cleaned.replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) {
    return { label: cleaned, numeric: null, isComingSoon: false };
  }
  return {
    label: `${settings.currencySymbol || '$'}${num.toFixed(2)}`,
    numeric: num,
    isComingSoon: false,
  };
}

export function categoryLabel(category: Product['category']): string {
  if (category === 'sun_catcher') return 'Sun Catcher';
  if (category === 'dream_catcher') return 'Dream Catcher';
  return 'Custom Order';
}
