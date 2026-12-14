import type { Product, ProductCategory } from '../types';

export type AestheticTag =
  | 'celestial'
  | 'boho'
  | 'forest'
  | 'pastel'
  | 'tree-of-life'
  | 'under-40'
  | 'housewarming'
  | 'nursery'
  | 'crystal-suncatcher'
  | 'macrame';

export interface SeoCollectionConfig {
  slug: string;
  navLabel: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  intro: string;
  localNote: string;
  showNurserySafetyNotice?: boolean;
  matchTag?: AestheticTag;
}

export const SEO_COLLECTIONS: SeoCollectionConfig[] = [
  {
    slug: 'handmade-gifts-perth',
    navLabel: 'Handmade Gifts Perth',
    h1: 'Handmade Gifts Crafted in Perth, WA',
    metaTitle: "Handmade Gifts Perth, WA — Crystal Sun & Dream Catchers | Tam's Dream World",
    metaDescription:
      'Shop meaningful handmade gifts crafted by Tamra in Perth, WA. Crystal sun catchers, dream catchers & macrame wall hangings with 1–3 day tracked AU shipping.',
    eyebrow: 'Perth, Western Australia Studio',
    intro:
      'Every piece in this curated Perth handmade gift edit is knotted, strung, and finished by hand in Western Australia. Whether you are shopping for a birthday, thank-you keepsake, or thoughtful surprise, each creation arrives gift-pouched and ready to hang.',
    localNote:
      'Dispatches from Perth, WA in 1–3 business days with Australia Post tracking (free tracked Australia-wide shipping over AU$80).',
  },
  {
    slug: 'housewarming-gifts-perth',
    navLabel: 'Housewarming Gifts Perth',
    h1: 'Handmade Housewarming Gifts in Perth, WA',
    metaTitle: "Housewarming Gifts Perth, WA — Sun Catchers & Wall Art | Tam's Dream World",
    metaDescription:
      'Celebrate a new home with handmade housewarming gifts from Perth, WA. Rainbow crystal sun catchers & woven wall hangings with fast tracked AU delivery.',
    eyebrow: 'New Home Keepsakes',
    intro:
      'Welcome friends and family into their new home with light-catching crystal prisms and warm macrame wall hangings handmade in Perth. Easy to hang in any sunny window or entryway, these one-of-a-kind pieces bring instant warmth to bare walls.',
    localNote:
      'Packed safely in protective gift packaging and posted from Perth, WA within 1–3 business days.',
    matchTag: 'housewarming',
  },
  {
    slug: 'baby-shower-nursery-decor',
    navLabel: 'Baby Shower & Nursery Decor',
    h1: 'Pastel Baby Shower & Nursery Wall Decor',
    metaTitle: "Baby Shower & Nursery Decor Perth — Pastel Dream Catchers | Tam's Dream World",
    metaDescription:
      'Soft pastel dream catchers & rainbow window hangings handmade in Perth, WA for baby showers and nursery walls. Tracked Australia-wide delivery.',
    eyebrow: 'Soft Pastel Keepsakes',
    intro:
      'Gentle blush pinks, sleepy moons, five-point stars, and pastel rainbows crafted by hand in Perth for thoughtful baby shower gifts and dreamy nursery feature walls.',
    localNote:
      'Each piece is decorative wall/window art only—hang high and securely out of reach of cots, babies, and young children.',
    showNurserySafetyNotice: true,
    matchTag: 'nursery',
  },
  {
    slug: 'crystal-window-suncatchers',
    navLabel: 'Crystal Window Suncatchers',
    h1: 'Crystal Window Sun Catchers Handmade in Perth',
    metaTitle: "Crystal Window Sun Catchers Australia — K9 Prisms | Tam's Dream World",
    metaDescription:
      'Fill your room with real sunlight rainbows. Shop handmade K9 crystal, rose quartz & amethyst window sun catchers made in Perth, WA. From AU$35.',
    eyebrow: 'Prism Rainbow Catchers',
    intro:
      'Strung with faceted K9 crystal prisms, rose quartz, amethyst, and luminous glass beads, our handmade window sun catchers turn bright morning and afternoon Australian sunshine into dancing wall rainbows.',
    localNote:
      'Hang 15–30cm inside a north- or east-facing sunny window for the brightest rainbow sparkles.',
    matchTag: 'crystal-suncatcher',
  },
  {
    slug: 'celestial-moon-star-decor',
    navLabel: 'Celestial Moon & Star Decor',
    h1: 'Celestial Crescent Moon & Star Decor',
    metaTitle: "Celestial Moon & Star Decor Perth — Handmade Hangings | Tam's Dream World",
    metaDescription:
      'Explore handmade crescent moon dream catchers, star macrame wall hangings & cosmic crystal sun catchers crafted in Perth, WA. Fast AU-wide postage.',
    eyebrow: 'Moons, Stars & Galaxy Vibes',
    intro:
      'Crescent moons, five-point stars, amethyst chips, and twilight galaxy palettes handmade in Perth for celestial bedrooms, reading corners, and sunlit sacred spaces.',
    localNote:
      'Available in ready-to-ship one-offs or custom-made in your favourite night-sky colours.',
    matchTag: 'celestial',
  },
  {
    slug: 'tree-of-life-suncatchers-dreamcatchers',
    navLabel: 'Tree of Life Pieces',
    h1: 'Tree of Life Sun Catchers & Dream Catchers',
    metaTitle: "Tree of Life Sun Catchers & Dream Catchers Perth | Tam's Dream World",
    metaDescription:
      'Hand-wrapped wire Tree of Life crystal sun catchers & woven dream catchers crafted in Perth, WA. Meaningful Australian handmade gifts from AU$35.',
    eyebrow: 'Symbol of Growth & Connection',
    intro:
      'Hand-twisted wire Tree of Life canopies set with tumbled crystal chips, chakra beads, and faceted rainbow prisms—symbolising grounding, new beginnings, and connection.',
    localNote:
      'A favourite for milestone birthdays, housewarmings, and Mother’s Day gifts across Australia.',
    matchTag: 'tree-of-life',
  },
  {
    slug: 'boho-macrame-wall-hangings',
    navLabel: 'Boho Macrame Wall Hangings',
    h1: 'Boho Macrame Dream Catchers & Wall Hangings',
    metaTitle: "Boho Macrame Wall Hangings & Dream Catchers Perth | Tam's Dream World",
    metaDescription:
      'Shop hand-knotted cotton boho macrame wall hangings & dream catchers made in Perth, WA. Coastal ivory, sage green, blush & triple-hoop statement pieces.',
    eyebrow: 'Hand-Knotted Cotton Boho',
    intro:
      'Hand-knotted cotton cord webbing, natural timber beads, and soft cascading plumes designed for coastal-boho bedrooms, sunlit living rooms, and layered gallery walls.',
    localNote:
      'Every hoop is wrapped and knotted by hand by Tamra in Perth, Western Australia.',
    matchTag: 'boho',
  },
  {
    slug: 'gifts-under-40-aud',
    navLabel: 'Gifts Under AU$40',
    h1: 'Handmade Australian Gifts Under AU$40',
    metaTitle: "Handmade Gifts Under $40 AUD — Perth Sun Catchers | Tam's Dream World",
    metaDescription:
      'Affordable handmade gifts under AU$40 crafted in Perth, WA. Sparkling window sun catchers & Tree of Life hangings with fast 1–3 day tracked AU shipping.',
    eyebrow: 'Thoughtful Gifts Under AU$40',
    intro:
      'Looking for an authentic Australian-made gift under AU$40? Browse our ready-to-ship window sun catchers and sparkling bead drops—all crafted by hand in Perth and gift-pouched for effortless giving.',
    localNote:
      'Mix and match two or more pieces to unlock free tracked Australia-wide shipping over AU$80.',
    matchTag: 'under-40',
  },
];

export function findSeoCollectionBySlug(
  slug: string | null | undefined,
): SeoCollectionConfig | undefined {
  if (!slug) return undefined;
  const clean = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  return SEO_COLLECTIONS.find((c) => c.slug === clean);
}

export interface TaggableProductLike {
  name: string;
  category: ProductCategory;
  colours: string;
  materials: string;
  details: string;
  price: string;
  priceAUD?: number;
  isCrystalGem?: boolean;
  colorTags?: string[];
  colourTags?: string[];
}

export function getNumericAudPrice(product: {
  price: string;
  priceAUD?: number;
}): number {
  if (
    typeof product.priceAUD === 'number' &&
    Number.isFinite(product.priceAUD) &&
    product.priceAUD > 0
  ) {
    return product.priceAUD;
  }
  const num = Number(String(product.price || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : 49;
}

export function deriveProductAestheticTags(
  product: TaggableProductLike,
): AestheticTag[] {
  const tags = new Set<AestheticTag>();
  const hay = [
    product.name,
    product.colours,
    product.materials,
    product.details,
    ...(product.colorTags || []),
    ...(product.colourTags || []),
  ]
    .join(' ')
    .toLowerCase();

  const priceNum = getNumericAudPrice(product);

  if (priceNum <= 40) {
    tags.add('under-40');
  }

  if (product.category === 'sun_catcher') {
    tags.add('crystal-suncatcher');
  }

  if (
    hay.includes('moon') ||
    hay.includes('star') ||
    hay.includes('crescent') ||
    hay.includes('galaxy') ||
    hay.includes('cosmic') ||
    hay.includes('aurora') ||
    hay.includes('celestial') ||
    hay.includes('space') ||
    hay.includes('sun & moon') ||
    hay.includes('sun and moon')
  ) {
    tags.add('celestial');
  }

  if (
    hay.includes('tree of life') ||
    hay.includes('tree-of-life') ||
    hay.includes('wire tree') ||
    hay.includes('star tree')
  ) {
    tags.add('tree-of-life');
  }

  if (
    product.category === 'dream_catcher' ||
    hay.includes('macrame') ||
    hay.includes('boho') ||
    hay.includes('cotton') ||
    hay.includes('feather') ||
    hay.includes('hoop')
  ) {
    tags.add('boho');
    if (product.category === 'dream_catcher' || hay.includes('macrame')) {
      tags.add('macrame');
    }
  }

  if (
    hay.includes('forest') ||
    hay.includes('leaf') ||
    hay.includes('sage') ||
    hay.includes('emerald') ||
    hay.includes('green') ||
    hay.includes('botanical') ||
    hay.includes('earth') ||
    hay.includes('desert') ||
    hay.includes('nature') ||
    hay.includes('mint')
  ) {
    tags.add('forest');
  }

  if (
    hay.includes('pastel') ||
    hay.includes('blush') ||
    hay.includes('pink') ||
    hay.includes('lavender') ||
    hay.includes('lilac') ||
    hay.includes('mint') ||
    hay.includes('peach') ||
    hay.includes('cream') ||
    hay.includes('soft') ||
    hay.includes('ivory')
  ) {
    tags.add('pastel');
  }

  if (
    tags.has('pastel') ||
    hay.includes('heart') ||
    hay.includes('star') ||
    hay.includes('moon') ||
    hay.includes('rainbow') ||
    hay.includes('butterfly') ||
    hay.includes('dream')
  ) {
    if (
      !hay.includes('black') &&
      !hay.includes('obsidian') &&
      !hay.includes('gothic') &&
      !hay.includes('crimson')
    ) {
      tags.add('nursery');
    }
  }

  if (
    product.category === 'sun_catcher' ||
    tags.has('tree-of-life') ||
    tags.has('boho') ||
    hay.includes('ivory') ||
    hay.includes('white') ||
    hay.includes('crystal') ||
    hay.includes('sage') ||
    hay.includes('desert')
  ) {
    tags.add('housewarming');
  }

  return Array.from(tags);
}

export function getProductsForCollection<
  T extends TaggableProductLike & { id?: string; featured?: boolean },
>(products: T[], collection: SeoCollectionConfig): T[] {
  if (collection.slug === 'handmade-gifts-perth') {
    // Showcase a rich balanced mix of featured dream catchers & crystal sun catchers (all 48 accessible, featured first)
    return [...products].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }

  if (collection.slug === 'gifts-under-40-aud') {
    return products
      .filter((p) => getNumericAudPrice(p) <= 40)
      .sort((a, b) => getNumericAudPrice(a) - getNumericAudPrice(b));
  }

  if (collection.slug === 'crystal-window-suncatchers') {
    return products.filter((p) => p.category === 'sun_catcher');
  }

  if (collection.slug === 'boho-macrame-wall-hangings') {
    return products.filter(
      (p) =>
        p.category === 'dream_catcher' ||
        deriveProductAestheticTags(p).includes('macrame'),
    );
  }

  if (!collection.matchTag) return products;

  const matched = products.filter((p) =>
    deriveProductAestheticTags(p).includes(collection.matchTag!),
  );
  return matched.length > 0 ? matched : products.slice(0, 12);
}

export function isCollectionRouteSlug(pathname: string): string | null {
  const clean = pathname.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return null;
  const hit = SEO_COLLECTIONS.find((c) => c.slug === clean);
  return hit ? hit.slug : null;
}

export function enrichProductWithTags(product: Product): Product & { tags: AestheticTag[] } {
  return {
    ...product,
    tags: deriveProductAestheticTags(product),
  };
}
