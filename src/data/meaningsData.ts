import type { Product } from '../types';

export type MeaningGroup = 'crystals' | 'motifs' | 'colours';

export interface MeaningEntry {
  id: string;
  title: string;
  group: MeaningGroup;
  groupLabel: string;
  subtitle: string;
  accentHex: string;
  symbolism: string;
  bestPlacement: string;
  giftOccasions: string[];
  keywords: string[];
  preferredIds?: string[];
}

export const MEANING_ENTRIES: MeaningEntry[] = [
  {
    id: 'k9-crystal-prisms',
    title: 'K9 Crystal Prisms',
    group: 'crystals',
    groupLabel: 'Crystals & Materials',
    subtitle: 'Optical clarity, rainbow light refraction & uplifting room energy',
    accentHex: '#00D4FF',
    symbolism:
      'Faceted K9 optical crystal prisms split direct sunlight into crisp spectral rainbows. In Feng Shui and modern interior styling, prism rainbows are treasured for lifting stagnant corners, brightening overcast moods, and turning quiet morning sunbeams into living light art.',
    bestPlacement:
      'Hang 15–30cm inside a north- or east-facing Australian window where unobstructed sunbeams hit the bottom crystal drop.',
    giftOccasions: ['Housewarming', 'New Home', 'Birthday', 'Desk & Study Refresh'],
    keywords: ['k9', 'crystal', 'prism', 'suncatcher', 'sun catcher', 'iridescent', 'clear'],
    preferredIds: [
      'cosmic-crescent-suncatcher',
      'aurora-prism-suncatcher',
      'suncatcher-14-pink-drop',
      'suncatcher-18-gold-mini-circle-star',
    ],
  },
  {
    id: 'raw-amethyst',
    title: 'Raw Amethyst',
    group: 'crystals',
    groupLabel: 'Crystals & Materials',
    subtitle: 'Tranquillity, restful evening wind-down & intuitive calm',
    accentHex: '#A855F7',
    symbolism:
      'Deep violet amethyst has been associated for centuries with serenity, mental clarity, and peaceful sleep. Paired with woven webbing or golden hoops, raw amethyst tones bring a soothing twilight presence to bedrooms and meditation nooks.',
    bestPlacement:
      'Above a bedhead, beside a reading chair, or near soft filtered window light (avoid intense all-day western summer glare to keep purple pigments vibrant).',
    giftOccasions: ['Restful Sleep Gift', 'Self-Care', 'Milestone Birthday', 'Meditation Space'],
    keywords: ['amethyst', 'violet', 'royal purple', 'purple', 'lavender'],
    preferredIds: [
      'emerald-starlight-dreamcatcher',
      'DC-29',
      'suncatcher-16-purple-tree-of-life',
      'suncatcher-19-purple-lotus',
    ],
  },
  {
    id: 'rose-quartz',
    title: 'Rose Quartz',
    group: 'crystals',
    groupLabel: 'Crystals & Materials',
    subtitle: 'Compassion, gentle warmth & heartfelt connection',
    accentHex: '#FF6FB5',
    symbolism:
      'Known widely as the stone of unconditional love and gentle harmony, soft blush rose quartz invites warmth, kindness, and emotional ease into shared spaces. Its translucent pink glow pairs naturally with warm gold wire and clear prisms.',
    bestPlacement:
      'Bedroom window sills, dressing tables, baby nurseries (out of reach), or welcoming entryways.',
    giftOccasions: ['Anniversary', 'Mother’s Day', 'Baby Shower', 'Best Friend Gift'],
    keywords: ['rose quartz', 'rose', 'blush', 'pink', 'heart'],
    preferredIds: [
      'aurora-prism-suncatcher',
      'suncatcher-14-pink-drop',
      'DC-06',
      'DC-01',
    ],
  },
  {
    id: 'agate-slices',
    title: 'Agate Slices',
    group: 'crystals',
    groupLabel: 'Crystals & Materials',
    subtitle: 'Grounding balance, organic patterning & timeless earth energy',
    accentHex: '#FFD166',
    symbolism:
      'Banded agate silhouettes celebrate natural geological symmetry—each ring representing steady grounding, resilience, and calm focus. Framed in celestial sun-and-moon motifs, agate-style centres anchor bright crystal refractions with moody depth.',
    bestPlacement:
      'Home offices, hallway windows, or sunlit lounge alcoves where light glows through the centre disc.',
    giftOccasions: ['Housewarming', 'New Job / Studio', 'Celestial Decor Lover'],
    keywords: ['agate', 'obsidian', 'slice', 'sun and moon', 'celestial'],
    preferredIds: [
      'suncatcher-20-moon-sun-agate',
      'DC-10',
      'DC-12',
    ],
  },
  {
    id: 'seven-chakra-stones',
    title: 'Seven-Chakra Stones',
    group: 'crystals',
    groupLabel: 'Crystals & Materials',
    subtitle: 'Full-spectrum harmony, vibrant creativity & joyful flow',
    accentHex: '#00FF9D',
    symbolism:
      'Arranging red, orange, yellow, green, blue, indigo, and violet stones or cords in sequence symbolises whole-body balance from grounded root energy to clear crown inspiration. In interiors, full-spectrum pieces radiate instant optimism.',
    bestPlacement:
      'Yoga rooms, craft studios, kids’ play corners (hung high), or sunny kitchen windows.',
    giftOccasions: ['Yoga & Wellness Gift', 'Housewarming', 'Creative Studio', 'Rainbow Lover'],
    keywords: ['chakra', 'rainbow', 'seven-chakra', 'spectrum'],
    preferredIds: [
      'suncatcher-21-rainbow-tree-of-life',
      'DC-08',
      'DC-22',
      'DC-32',
    ],
  },
  {
    id: 'copper-tree-of-life',
    title: 'Copper Tree of Life',
    group: 'crystals',
    groupLabel: 'Crystals & Materials',
    subtitle: 'Family roots, steady growth, strength & interconnectedness',
    accentHex: '#F59E0B',
    symbolism:
      'Hand-twisted copper wire branches rising from intertwined roots symbolise family unity, personal renewal, and deep grounding. Copper’s warm rose-gold lustre conducts light softly and matures with artisanal character.',
    bestPlacement:
      'Living room windows, family gathering walls, or sunlit hallways welcoming guests.',
    giftOccasions: ['Housewarming', 'Family Milestone', 'Wedding / Anniversary', 'Mother’s Day'],
    keywords: ['tree of life', 'copper', 'tree'],
    preferredIds: [
      'suncatcher-16-purple-tree-of-life',
      'suncatcher-21-rainbow-tree-of-life',
      'suncatcher-22-blue-tree-of-life',
      'DC-05',
      'DC-29',
      'suncatcher-18-gold-mini-circle-star',
    ],
  },
  {
    id: 'crescent-moon-and-stars',
    title: 'Crescent Moon & Stars',
    group: 'motifs',
    groupLabel: 'Motifs & Charms',
    subtitle: 'New beginnings, night-sky wonder & guiding intuition',
    accentHex: '#7CF2C0',
    symbolism:
      'The crescent moon represents fresh chapters, gentle cycles, and quiet reflection, while five-point stars stand for hope, guidance, and big dreams. Together they create a timeless celestial focal point for sleep sanctuaries.',
    bestPlacement:
      'Centred over a bedhead, beside sheer bedroom curtains, or in a cosy reading nook.',
    giftOccasions: ['New Chapter / Moving', 'Baby Shower', 'Stargazer Birthday', 'Teen Bedroom'],
    keywords: ['crescent', 'moon', 'star', 'celestial', 'galaxy', 'space'],
    preferredIds: [
      'DC-02',
      'DC-01',
      'DC-11',
      'DC-16',
      'DC-24',
      'cosmic-crescent-suncatcher',
      'neon-moon-dreamcatcher',
    ],
  },
  {
    id: 'owl-and-butterfly-charms',
    title: 'Owl & Butterfly Charms',
    group: 'motifs',
    groupLabel: 'Motifs & Charms',
    subtitle: 'Quiet wisdom, transformation & joyful lightness',
    accentHex: '#C084FC',
    symbolism:
      'Owls have long stood for watchful wisdom, intuition, and calm nocturnal protection—making woven owl wall hangings beloved in nurseries and libraries. Butterflies emblemise graceful transformation, fresh starts, and lightness of spirit.',
    bestPlacement:
      'Nursery accent walls (hung securely high), home studies, or entryway gallery walls.',
    giftOccasions: ['Baby Shower', 'Graduation', 'New Beginning', 'Nature Lover'],
    keywords: ['owl', 'butterfly', 'peacock', 'tiger'],
    preferredIds: [
      'DC-15',
      'DC-33',
      'suncatcher-15-blue-moon-dreamcatcher',
      'DC-28',
    ],
  },
  {
    id: 'colour-blush-pink',
    title: 'Blush Pink',
    group: 'colours',
    groupLabel: 'Dreamcatcher Colours',
    subtitle: 'Tenderness, soft romance & nurturing warmth',
    accentHex: '#FF6FB5',
    symbolism:
      'Blush and dusty rose cords soften crisp white walls and add comforting warmth without overpowering neutral linen or timber. In colour psychology, gentle pinks encourage kindness, self-compassion, and calm rest.',
    bestPlacement:
      'Pastel bedrooms, nursery nooks (out of reach), and sunlit dressing corners.',
    giftOccasions: ['Baby Shower', 'Birthday', 'Valentine’s / Anniversary', 'Self-Care'],
    keywords: ['blush', 'pink', 'rose', 'pastel pink'],
    preferredIds: ['DC-01', 'DC-31', 'DC-06', 'suncatcher-14-pink-drop'],
  },
  {
    id: 'colour-sage-green',
    title: 'Sage Green',
    group: 'colours',
    groupLabel: 'Dreamcatcher Colours',
    subtitle: 'Botanical renewal, harmony & coastal Australian calm',
    accentHex: '#00FF9D',
    symbolism:
      'Inspired by eucalyptus leaves and sunlit bushland, sage and forest green threads restore visual equilibrium and pair effortlessly with indoor plants, oak furniture, and neutral plaster walls.',
    bestPlacement:
      'Next to indoor pothos or olive plants, botanical lounges, and restful main bedrooms.',
    giftOccasions: ['Housewarming', 'Plant Lover', 'Gender-Neutral Nursery', 'Perth Coastal Decor'],
    keywords: ['sage', 'green', 'forest', 'mint', 'emerald', 'leaf'],
    preferredIds: ['DC-04', 'DC-13', 'DC-18', 'DC-25', 'DC-30'],
  },
  {
    id: 'colour-violet',
    title: 'Violet & Lavender',
    group: 'colours',
    groupLabel: 'Dreamcatcher Colours',
    subtitle: 'Imagination, twilight serenity & creative depth',
    accentHex: '#A855F7',
    symbolism:
      'From whisper-soft lavender to cosmic royal purple, violet shades bridge calm blues and warm pinks. They evoke creativity, evening relaxation, and dreamy stargazing energy.',
    bestPlacement:
      'Bedrooms, creative studios, meditation alcoves, and sunset-facing windows.',
    giftOccasions: ['Creative Friend', 'Teen Room Refresh', 'Birthday', 'Mindfulness Gift'],
    keywords: ['violet', 'purple', 'lavender', 'amethyst', 'lotus'],
    preferredIds: ['DC-09', 'DC-11', 'DC-23', 'DC-29', 'DC-33', 'suncatcher-17-purple-star-tree'],
  },
  {
    id: 'colour-turquoise',
    title: 'Turquoise & Ocean Blue',
    group: 'colours',
    groupLabel: 'Dreamcatcher Colours',
    subtitle: 'Coastal clarity, open skies & refreshing serenity',
    accentHex: '#00D4FF',
    symbolism:
      'Echoing Western Australia’s Indian Ocean shoreline, turquoise, aqua, and sky-blue cords represent clear communication, emotional lightness, and breezy coastal tranquillity.',
    bestPlacement:
      'Sunlit coastal lounges, airy guest rooms, and bright east-facing bedroom windows.',
    giftOccasions: ['Coastal Housewarming', 'Ocean Lover', 'New Home in Perth'],
    keywords: ['turquoise', 'ocean', 'aqua', 'blue', 'sapphire', 'sky'],
    preferredIds: ['DC-24', 'DC-14', 'DC-28', 'suncatcher-22-blue-tree-of-life', 'suncatcher-15-blue-moon-dreamcatcher'],
  },
  {
    id: 'colour-crimson',
    title: 'Crimson & Terracotta',
    group: 'colours',
    groupLabel: 'Dreamcatcher Colours',
    subtitle: 'Courage, passionate warmth & sunset statement energy',
    accentHex: '#FB7185',
    symbolism:
      'Rich crimson, burgundy, and warm desert terracotta threads anchor a room with bold confidence and fiery WA sunset energy. Ideal when neutral spaces crave an unforgettable sculptural focal point.',
    bestPlacement:
      'Statement walls above sofas, warm timber bedrooms, or boho dining rooms.',
    giftOccasions: ['Bold Statement Gift', 'Housewarming', 'Anniversary'],
    keywords: ['crimson', 'red', 'burgundy', 'terracotta', 'sunset'],
    preferredIds: ['DC-19', 'DC-34', 'DC-17'],
  },
  {
    id: 'colour-ivory',
    title: 'Ivory & Natural Cream',
    group: 'colours',
    groupLabel: 'Dreamcatcher Colours',
    subtitle: 'Pure simplicity, light airiness & effortless boho versatility',
    accentHex: '#F8FAFC',
    symbolism:
      'Undyed cream, crisp white, and warm ivory cotton cords reflect natural daylight and celebrate intricate hand-knotted textures without competing with existing bedding or art—the safest choice when gifting.',
    bestPlacement:
      'Linen bedheads, minimalist coastal lounges, and calm gender-neutral nurseries.',
    giftOccasions: ['Wedding', 'Housewarming', 'Baby Shower', 'Minimalist Home'],
    keywords: ['ivory', 'white', 'cream', 'oat', 'beige'],
    preferredIds: ['DC-03', 'DC-05', 'DC-15', 'DC-16', 'DC-06'],
  },
];

export function getMatchingProductsForMeaning(
  entry: MeaningEntry,
  products: Product[],
  limit = 4,
): Product[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const picked: Product[] = [];
  const seen = new Set<string>();

  for (const id of entry.preferredIds || []) {
    const prod = byId.get(id);
    if (prod && !seen.has(prod.id)) {
      picked.push(prod);
      seen.add(prod.id);
    }
  }

  if (picked.length < limit) {
    const scored = products
      .filter((p) => !seen.has(p.id))
      .map((p) => {
        const hay = `${p.name} ${p.colours} ${p.materials} ${p.details}`.toLowerCase();
        let score = 0;
        for (const kw of entry.keywords) {
          if (hay.includes(kw.toLowerCase())) {
            score += kw.includes(' ') ? 3 : 2;
          }
        }
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    for (const item of scored) {
      if (picked.length >= limit) break;
      picked.push(item.p);
      seen.add(item.p.id);
    }
  }

  return picked.slice(0, limit);
}
