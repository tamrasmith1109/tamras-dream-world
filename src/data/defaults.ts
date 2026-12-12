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
import { DREAMCATCHER_PRODUCTS } from './dreamcatchersCatalog';
import type { Product, StoreSettings } from '../types';

export const DEFAULT_LOGO_URL = logoImg;

export const DEFAULT_SETTINGS: StoreSettings = {
  tamEmail: '',
  domain: 'tamsdreamworld.com',
  announcementText: "✦ ENTER TAM'S DREAM WORLD ✦",
  aboutStory: '',
  aboutPhotoUrl: '',
  logoUrl: '',
  enableRealPrices: true,
  currencySymbol: 'AU$',
};

export function getCustomOrderPrice(size?: string): string {
  const s = (size || '').trim().toLowerCase();
  if (s === 'small') return '45.00';
  if (s === 'large') return '65.00';
  return '55.00';
}

// Default catalogue with starter AU$ prices (every price is editable anytime in Admin Panel)
export const DEFAULT_PRODUCTS: Product[] = [
  ...DREAMCATCHER_PRODUCTS,
  {
    id: 'suncatcher-14-pink-drop',
    name: 'Pink Drop — Pink & Clear Crystal Drop Suncatcher',
    category: 'sun_catcher',
    colours: 'Pink, soft rose pink, clear, gold',
    size: 'Total length: Approx. 40cm from top of chain to bottom drop / Drop width: Approx. 6cm / Weight: Lightweight',
    materials:
      'Beads: Acrylic / resin imitation crystal beads in pink + clear (lightweight, shatter-resistant — not natural stone) / Centre: Pink acrylic / resin teardrop with gold-tone filigree frame / Bottom drop: Large clear acrylic / resin teardrop prism / Chain: Silver-tone alloy chain with gold-tone rhinestone spacers',
    details:
      "Meet Pink Drop — a soft pink suncatcher with a pretty pink teardrop in the middle and a big clear prism at the bottom. It features a strand of pink and clear crystal-style beads, a pink teardrop in a gold filigree frame, and a large clear teardrop that throws rainbows in direct sunlight. Hang it in a sunny window, on a balcony, or in your car. It's lightweight and shatter-resistant, so it's perfect for a bedroom, nursery, living room, or as a sweet gift. For the best rainbow effect, hang it where it gets direct morning or afternoon sun.",
    whatsIncluded: '1 x Pink Drop Suncatcher / 1 x hanging hook / Gift pouch',
    care: 'Indoor use only. Wipe clean with a soft dry cloth. Keep out of heavy rain and strong wind.',
    imageUrl: suncatcher14Img,
    price: '39.00',
    featured: true,
    inStock: true,
  },
  {
    id: 'suncatcher-15-blue-moon-dreamcatcher',
    name: 'Blue Moon Dreamcatcher — Blue Moon & Dreamcatcher Suncatcher',
    category: 'sun_catcher',
    colours: 'Gold, blue, deep blue, light blue, white, teal, turquoise, purple',
    size: 'Total length: Approx. 40cm from top of chain to bottom feather / Moon width: Approx. 8cm / Weight: Lightweight',
    materials:
      'Frame: Gold-tone wire-wrapped crescent moon / Chips: Blue acrylic / resin imitation chips (lightweight, shatter-resistant — not natural stone) / Centre: Blue enamel-style peacock feather / Drops: Acrylic / resin imitation crystal beads in blue + clear / Bottom: Gold-tone alloy feather / Chain: Gold-tone alloy chain',
    details:
      "Meet Blue Moon Dreamcatcher — a blue crescent moon with a peacock feather in the middle, made to catch dreams and sunlight. It features a gold wire moon filled with blue chips, a blue peacock feather, and three strands of blue and clear beads with a gold feather at the bottom. In direct sunlight it sparkles blue and throws rainbows. Hang it in a sunny window, on a balcony, or in your car. It's lightweight and shatter-resistant, so it's perfect for a bedroom, nursery, meditation corner, or as a gift. For the best rainbow effect, hang it where it gets direct morning or afternoon sun.",
    whatsIncluded: '1 x Blue Moon Dreamcatcher Suncatcher / 1 x hanging hook / Gift pouch',
    care: 'Indoor use only. Wipe clean with a soft dry cloth. Keep out of heavy rain and strong wind.',
    imageUrl: suncatcher15Img,
    price: '39.00',
    featured: true,
    inStock: true,
  },
  {
    id: 'suncatcher-16-purple-tree-of-life',
    name: 'Purple Tree of Life Circle — Purple Tree of Life Suncatcher',
    category: 'sun_catcher',
    colours: 'Gold, copper, purple, lavender, clear, light blue, gold',
    size: 'Total length: Approx. 42cm from top of chain to bottom leaf / Circle width: Approx. 9cm / Weight: Lightweight',
    materials:
      'Frame: Gold-tone / copper-tone wire-wrapped Tree of Life circle / Chips: Purple acrylic / resin imitation chips (lightweight, shatter-resistant — not natural stone) / Beads: Acrylic / resin imitation crystal beads in clear + light blue / Drops: Gold-tone alloy charms + clear beads + gold leaf / Chain: Gold-tone alloy chain',
    details:
      "Meet Purple Tree of Life Circle — a purple Tree of Life suncatcher with clear beads all around the circle. It features a copper wire tree filled with purple chips, a half-circle of clear crystal-style beads, and three hanging strands with clear beads and gold charms, finished with a gold leaf. In direct sunlight it sparkles purple and throws rainbows. Hang it in a sunny window, on a balcony, or in your car. It's lightweight and shatter-resistant, so it's perfect for a bedroom, living room, meditation corner, or as a meaningful gift. For the best rainbow effect, hang it where it gets direct morning or afternoon sun.",
    whatsIncluded: '1 x Purple Tree of Life Circle Suncatcher / 1 x hanging hook / Gift pouch',
    care: 'Indoor use only. Wipe clean with a soft dry cloth. Keep out of heavy rain and strong wind.',
    imageUrl: suncatcher16Img,
    price: '39.00',
    featured: true,
    inStock: true,
  },
  {
    id: 'suncatcher-17-purple-star-tree',
    name: 'Purple Star Tree — Purple Star Tree of Life Suncatcher',
    category: 'sun_catcher',
    colours: 'Purple, lavender, clear, iridescent white, copper',
    size: 'Total length: Approx. 48cm from top of cord to bottom drop / Star width: Approx. 14cm / Weight: Lightweight',
    materials:
      'Frame: Purple fabric-wrapped star shape / Tree: Copper-tone wire Tree of Life inside star / Chips: Purple acrylic / resin imitation chips (lightweight, shatter-resistant — not natural stone) / Drops: Acrylic / resin imitation crystal beads in clear + iridescent + purple-white agate-style slice / Cord: Purple cord hanger / Chains: Gold-tone alloy chains',
    details:
      "Meet Purple Star Tree — a big purple star with a Tree of Life inside, made to stand out in any window. It features a purple star frame with a copper wire tree filled with purple chips, and three hanging strands with clear beads and a purple-white agate-style slice at the bottom. In direct sunlight it sparkles purple and throws rainbows. Hang it in a sunny window, on a wall, or on a balcony. It's lightweight and shatter-resistant, so it's perfect for a bedroom, living room, or as a statement gift. For the best rainbow effect, hang it where it gets direct morning or afternoon sun.",
    whatsIncluded: '1 x Purple Star Tree Suncatcher / 1 x hanging hook / Gift pouch',
    care: 'Indoor use only. Wipe clean with a soft dry cloth. Keep out of heavy rain and strong wind.',
    imageUrl: suncatcher17Img,
    price: '39.00',
    featured: true,
    inStock: true,
  },
  {
    id: 'suncatcher-18-gold-mini-circle-star',
    name: 'Gold Mini Circle Star — Gold Mini Tree of Life Suncatcher',
    category: 'sun_catcher',
    colours: 'Gold, copper, clear, light blue, purple',
    size: 'Total length: Approx. 32cm from top of chain to bottom leaf / Circle width: Approx. 7cm / Weight: Lightweight',
    materials:
      'Frame: Gold-tone / copper-tone wire-wrapped Tree of Life circle / Chips: Clear acrylic / resin imitation chips (lightweight, shatter-resistant — not natural stone) / Beads: Acrylic / resin imitation crystal beads in clear + light blue + purple / Drops: Gold-tone alloy charms + clear beads + gold leaf / Chain: Gold-tone alloy chain',
    details:
      "Meet Gold Mini Circle Star — a small, delicate Tree of Life suncatcher in gold and clear. It features a copper wire tree filled with clear chips, a circle of clear crystal-style beads, and three short hanging strands with clear beads and gold charms, finished with a gold leaf. In direct sunlight it sparkles and throws tiny rainbows. Hang it in a small sunny window, on a balcony, or in your car. It's lightweight and shatter-resistant, so it's perfect for a bedroom, office, or as a little gift. For the best rainbow effect, hang it where it gets direct morning or afternoon sun.",
    whatsIncluded: '1 x Gold Mini Circle Star Suncatcher / 1 x hanging hook / Gift pouch',
    care: 'Indoor use only. Wipe clean with a soft dry cloth. Keep out of heavy rain and strong wind.',
    imageUrl: suncatcher18Img,
    price: '39.00',
    featured: true,
    inStock: true,
  },
  {
    id: 'suncatcher-19-purple-lotus',
    name: 'Purple Lotus — Purple Lotus Tree of Life Suncatcher',
    category: 'sun_catcher',
    colours: 'Gold, copper, purple, lavender, clear, light blue, gold',
    size: 'Total length: Approx. 42cm from top of chain to bottom leaf / Circle width: Approx. 9cm / Weight: Lightweight',
    materials:
      'Frame: Gold-tone / copper-tone wire-wrapped Tree of Life circle / Chips: Purple acrylic / resin imitation chips (lightweight, shatter-resistant — not natural stone) / Beads: Acrylic / resin imitation crystal beads in clear + light blue / Drops: Gold-tone alloy charms + clear beads + gold leaf / Chain: Gold-tone alloy chain',
    details:
      "Meet Purple Lotus — a purple Tree of Life suncatcher that looks like a lotus in bloom. It features a copper wire tree filled with purple chips, a half-circle of clear crystal-style beads, and three hanging strands with clear beads and gold charms, finished with a gold leaf. In direct sunlight it sparkles purple and throws rainbows. Hang it in a sunny window, on a balcony, or in your car. It's lightweight and shatter-resistant, so it's perfect for a bedroom, living room, meditation corner, or as a calming gift. For the best rainbow effect, hang it where it gets direct morning or afternoon sun.",
    whatsIncluded: '1 x Purple Lotus Suncatcher / 1 x hanging hook / Gift pouch',
    care: 'Indoor use only. Wipe clean with a soft dry cloth. Keep out of heavy rain and strong wind.',
    imageUrl: suncatcher19Img,
    price: '39.00',
    featured: true,
    inStock: true,
  },
  {
    id: 'suncatcher-20-moon-sun-agate',
    name: 'Moon Sun Agate — Moon, Sun & Agate-Style Suncatcher',
    category: 'sun_catcher',
    colours: 'Black, silver, white, cream, red, clear, iridescent rainbow AB',
    size: 'Total length: Approx. 52cm from top of chain to bottom drop / Longest piece: Agate-style slice approx. 12cm / Weight: Lightweight',
    materials:
      'Charms: Silver-tone / black alloy crescent moon + sun face + half-moon / Slice: White / cream acrylic / resin imitation agate-style slice (lightweight, shatter-resistant — not natural stone) / Beads: Acrylic / resin imitation crystal beads in clear + iridescent AB / Bottom drop: Large clear acrylic / resin teardrop prism / Chain: Silver-tone alloy chain',
    details:
      "Meet Moon Sun Agate — a long moon and sun suncatcher with a cream agate-style slice in the middle. It features a black crescent moon with a clear iridescent bead, a long cream agate-style slice, a red sun face in a silver circle, a silver half-moon, and a big clear teardrop at the bottom. In direct sunlight it throws rainbows and sparkles. Hang it in a tall sunny window, on a balcony door, or in your car. It's lightweight and shatter-resistant, so it's perfect for a bedroom, living room, or as a celestial gift. For the best rainbow effect, hang it where it gets direct morning or afternoon sun.",
    whatsIncluded: '1 x Moon Sun Agate Suncatcher / 1 x hanging hook / Gift pouch',
    care: 'Indoor use only. Wipe clean with a soft dry cloth. Keep out of heavy rain and strong wind.',
    imageUrl: suncatcher20Img,
    price: '39.00',
    featured: true,
    inStock: true,
  },
  {
    id: 'suncatcher-21-rainbow-tree-of-life',
    name: 'Rainbow Tree of Life — Rainbow Chakra Tree of Life Suncatcher',
    category: 'sun_catcher',
    colours: 'Copper, rainbow chakra — purple, blue, mint, yellow, orange, red, clear, gold',
    size: 'Total length: Approx. 42cm from top of chain to bottom leaf / Circle width: Approx. 9cm / Weight: Lightweight',
    materials:
      'Frame: Copper-tone wire-wrapped Tree of Life circle / Chips: Rainbow acrylic / resin imitation chakra chips (lightweight, shatter-resistant — not natural stone) / Beads: Acrylic / resin imitation crystal beads in clear + purple / Drops: Gold-tone alloy charms + purple beads + gold leaf / Chain: Gold-tone alloy chain',
    details:
      "Meet Rainbow Tree of Life — a full rainbow Tree of Life suncatcher. It features a copper wire tree filled with rainbow chakra chips, a half-circle of clear crystal-style beads, and three hanging strands with clear and purple beads and gold charms, finished with a gold leaf. In direct sunlight it throws rainbows everywhere. Hang it in a sunny window, on a balcony, or in your car. It's lightweight and shatter-resistant, so it's perfect for a bedroom, living room, meditation corner, or as a colourful meaningful gift. For the best rainbow effect, hang it where it gets direct morning or afternoon sun.",
    whatsIncluded: '1 x Rainbow Tree of Life Suncatcher / 1 x hanging hook / Gift pouch',
    care: 'Indoor use only. Wipe clean with a soft dry cloth. Keep out of heavy rain and strong wind.',
    imageUrl: suncatcher21Img,
    price: '39.00',
    featured: true,
    inStock: true,
  },
  {
    id: 'suncatcher-22-blue-tree-of-life',
    name: 'Blue Tree of Life — Blue Tree of Life Suncatcher',
    category: 'sun_catcher',
    colours: 'Gold, copper, deep blue, light blue, clear, gold',
    size: 'Total length: Approx. 42cm from top of chain to bottom leaf / Circle width: Approx. 9cm / Weight: Lightweight',
    materials:
      'Frame: Gold-tone / copper-tone wire-wrapped Tree of Life circle / Chips: Deep blue acrylic / resin imitation chips (lightweight, shatter-resistant — not natural stone) / Beads: Acrylic / resin imitation crystal beads in clear + blue / Drops: Gold-tone alloy charms + clear beads + gold leaf / Chain: Gold-tone alloy chain',
    details:
      "Meet Blue Tree of Life — a deep blue Tree of Life suncatcher for calm, ocean vibes. It features a copper wire tree filled with deep blue chips, a circle of clear crystal-style beads, and three hanging strands with clear and blue beads and gold charms, finished with a gold leaf. In direct sunlight it sparkles blue and throws rainbows. Hang it in a sunny window, on a balcony, or in your car. It's lightweight and shatter-resistant, so it's perfect for a bedroom, living room, meditation corner, or as a calming gift. For the best rainbow effect, hang it where it gets direct morning or afternoon sun.",
    whatsIncluded: '1 x Blue Tree of Life Suncatcher / 1 x hanging hook / Gift pouch',
    care: 'Indoor use only. Wipe clean with a soft dry cloth. Keep out of heavy rain and strong wind.',
    imageUrl: suncatcher22Img,
    price: '39.00',
    featured: true,
    inStock: true,
  },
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
    price: '39.00',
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
    price: '39.00',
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
    price: '39.00',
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
    price: '39.00',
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
    price: '39.00',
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

export function normalizeProductPrice(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  // Strip common currency prefixes/symbols & commas if user typed "$45" or "NZ$45.5"
  const stripped = trimmed
    .replace(/^(NZ\$|AU\$|A\$|US\$|NZD|AUD|USD|\$|£|€)\s*/i, '')
    .replace(/,/g, '')
    .trim();
  if (!stripped) return '';
  // If purely numeric (e.g. "45", "45.5", "45.00"), normalize to 2 decimal places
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
