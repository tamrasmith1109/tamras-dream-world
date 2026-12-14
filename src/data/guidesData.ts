import type { Product } from '../types';
import { getProductSlug } from '../utils/productSlug';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  tip?: string;
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface SeoGuideArticle {
  slug: string;
  title: string;
  shortTitle: string;
  metaTitle: string;
  metaDescription: string;
  category: string;
  readTime: string;
  publishedDate: string;
  heroSummary: string;
  recommendedSlugs: string[];
  sections: GuideSection[];
  faqs: GuideFaq[];
  ctaLabel: string;
  ctaTarget: 'visualizer' | 'meanings' | 'hint' | 'custom';
}

export const SEO_GUIDES: SeoGuideArticle[] = [
  {
    slug: 'where-to-hang-crystal-suncatcher-australia',
    title:
      'Where to Hang a Crystal Suncatcher for Maximum Rainbows in Australian Homes',
    shortTitle: 'Where to Hang Crystal Suncatchers in Australia',
    metaTitle:
      "Where to Hang a Crystal Suncatcher in Australia | Tam's Dream World",
    metaDescription:
      'Southern Hemisphere sunlight guide for Perth & Australian homes: discover the best north- and east-facing windows, hanging distance, and crystal prism care for maximum rainbows.',
    category: 'Sunlight & Placement',
    readTime: '5 min read',
    publishedDate: '2026-12-14',
    heroSummary:
      'Because Australia sits in the Southern Hemisphere, sunlight tracks across the northern sky—meaning northern and eastern windows unlock the brightest, longest-lasting indoor rainbow displays all year round.',
    recommendedSlugs: [
      'cosmic-crescent-k9-crystal-suncatcher',
      'aurora-glow-rose-quartz-and-crystal-suncatcher',
      'rainbow-chakra-tree-of-life-suncatcher',
      'golden-mini-tree-of-life-suncatcher',
    ],
    sections: [
      {
        heading: '1. Why North- and East-Facing Windows Win in Australia',
        paragraphs: [
          'Most suncatcher guides online are written for Northern Hemisphere homes and tell you to look south. In Perth, Sydney, Melbourne, Brisbane, and across Australia, the sun sweeps through the northern sky—so a south-facing window rarely gets direct sunbeams.',
          'An unobstructed north-facing window catches steady sunlight from mid-morning through mid-afternoon, especially in autumn, winter, and spring when the sun sits lower and shines deep into bedrooms and lounges. East-facing windows are ideal if you love waking up to dancing morning rainbows across your walls and bedding.',
        ],
        bullets: [
          'North-facing windows: Longest daily window of crisp prism rainbows, particularly April through September.',
          'East-facing windows: Gentle golden morning sunbeams from sunrise until roughly 10:30am.',
          'West-facing windows: Dramatic warm late-afternoon rainbows—great for K9 crystal and metal frames, though best avoided for dyed cotton macrame cords exposed to harsh WA summer UV.',
        ],
      },
      {
        heading: '2. The 15cm to 30cm Glass Distance Sweet Spot',
        paragraphs: [
          'Pressing a crystal prism flush against window glass cuts off half its refraction angles and can make the pendant tap against the pane in a coastal Fremantle Doctor breeze. Instead, hang your suncatcher 15cm to 30cm back from the glass—off a curtain rod, ceiling cup hook, or discreet suction hook on a clean top transom.',
          'That extra breathing room lets natural air currents spin the faceted K9 drop slowly, sweeping tiny rainbows across opposite walls, ceilings, and timber floors.',
        ],
        tip: 'Quick test before mounting a hook: stand by your chosen window at 9am or 2pm and hold a hand where the bottom crystal drop will sit. If direct sunlight hits your palm with a sharp shadow behind it, your prism will project bright rainbows.',
      },
      {
        heading: '3. Choosing the Right Drop Length for Your Window',
        paragraphs: [
          'Standard Australian sliding and awning windows look most balanced when the focal crystal drop hangs right in the upper-to-middle third of the sunny glass pane rather than below the sill.',
          'Compact 32cm–35cm pieces like the Golden Mini Tree of Life Suncatcher and Cosmic Crescent K9 Crystal Suncatcher sit effortlessly inside kitchen, bathroom, or bedside windows, while 42cm–52cm drops such as the Rainbow Chakra Tree of Life or Celestial Sun & Moon Agate-Style Suncatcher anchor taller living room glass.',
        ],
      },
      {
        heading: '4. Keeping Faceted K9 Crystal Prisms Sparkling Clear',
        paragraphs: [
          'Even a faint film of household dust or coastal salt mist softens rainbow sharpness. Once a month, gently wipe your crystal prism with a dry, lint-free microfibre cloth (avoid ammonia window sprays on gold or copper wire wraps).',
          'Want to preview how a 32cm or 48cm crystal suncatcher will look in a sunlit window before ordering? Test any piece in our Interactive Room Visualizer.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do crystal suncatchers work through tinted or double-glazed Australian windows?',
        answer:
          'Yes! Clear double-glazed glass still allows strong rainbow refraction whenever direct sunlight hits the prism. Heavily dark-tinted windows reduce brightness slightly, so opt for larger faceted K9 prisms in your sunniest north or east pane.',
      },
      {
        question: 'Can I hang a handmade suncatcher outdoors on an alfresco patio?',
        answer:
          'Tamra’s crystal suncatchers are crafted for indoor windows or well-sheltered verandas completely protected from rain, sprinklers, and coastal winds so the wire finishes and crystal clarity stay pristine.',
      },
    ],
    ctaLabel: 'Preview Suncatchers in a Sunlit Window',
    ctaTarget: 'visualizer',
  },
  {
    slug: 'perth-housewarming-gifts-under-50',
    title: 'Thoughtful Handmade Housewarming Gifts in Perth Under AU$50',
    shortTitle: 'Perth Housewarming Gifts Under AU$50',
    metaTitle:
      "Handmade Housewarming Gifts in Perth Under AU$50 | Tam's Dream World",
    metaDescription:
      'Looking for meaningful Perth housewarming gifts under AU$50? Explore handmade crystal sun catchers, Tree of Life window prisms, and coastal boho dreamcatchers with 1–3 day WA dispatch.',
    category: 'Perth Gift Ideas',
    readTime: '4 min read',
    publishedDate: '2026-12-14',
    heroSummary:
      'Skip generic department-store candles. Every handmade crystal sun catcher and woven dream catcher under AU$50 from Tamra’s Perth studio arrives ready to hang and brings lasting warmth to a brand-new home.',
    recommendedSlugs: [
      'golden-mini-tree-of-life-suncatcher',
      'ocean-blue-tree-of-life-suncatcher',
      'ivory-boho-circle-dreamcatcher',
      'forest-sage-circle-dreamcatcher',
    ],
    sections: [
      {
        heading: '1. Why Handmade Perth Decor Makes an Unforgettable Housewarming Gift',
        paragraphs: [
          'Moving into a new house or rental in Perth comes with bare plaster walls and bright WA sunlight waiting to be softened. A locally handmade piece immediately makes a house feel lived-in and personal—without forcing the new homeowners to guess where to store bulky kitchenware.',
          'Because Tamra crafts and packs ready-made pieces locally in Perth, WA, orders dispatch within 1–3 business days with tracked Australia Post delivery (2–4 business days within WA and 4–7 days interstate).',
        ],
      },
      {
        heading: '2. Best Crystal Sun Catchers Under AU$40 (Easy to Hang in Rentals!)',
        paragraphs: [
          'Renting or unsure about drilling into fresh plaster? Lightweight crystal sun catchers from AU$35 to AU$39 hang effortlessly from an existing curtain rod or clear removable window hook—zero nail holes required.',
          'Tree of Life designs like the Golden Mini Tree of Life Suncatcher (AU$35) and Ocean Blue Tree of Life Suncatcher (AU$38) carry deep housewarming symbolism of strong roots, fresh growth, and welcoming warmth.',
        ],
        bullets: [
          'Under AU$40 sweet spot: Golden Mini Tree of Life (AU$35), Rose Filigree Teardrop (AU$37), Ocean Blue Tree of Life (AU$38), Rainbow Chakra Tree of Life (AU$39).',
          'Renter-friendly: Under 120g lightweight balance hangs securely from curtain rods or command hooks.',
          'Bundle tip: Pair any two pieces over AU$80 total to unlock FREE tracked shipping anywhere in Australia.',
        ],
      },
      {
        heading: '3. Coastal Neutral Dream Catchers for AU$45–AU$49',
        paragraphs: [
          'If you do not know the new owners’ exact colour scheme, stick to timeless coastal-boho neutrals. The Ivory Boho Circle Dreamcatcher (AU$45) blends seamlessly with oak timber, cream bouclé, and white linen, while the Forest Sage Circle Dreamcatcher (AU$45) pairs beautifully with indoor plants.',
          'For a touch of symbolism, the White Tree of Life Macrame Dreamcatcher (AU$49) combines hand-knotted macrame cords with a copper-gold Tree of Life centre.',
        ],
        tip: 'Not sure which colour palette they prefer? Send them a playful link from our Drop a Gift Hint tool or explore our Crystal & Colour Meaning Guide to match a piece to their home vibe.',
      },
    ],
    faqs: [
      {
        question: 'How quickly do housewarming orders ship within Perth and WA?',
        answer:
          'All ready-made pieces dispatch from Perth within 1–3 business days with Australia Post tracking. Most Perth metro and regional WA parcels arrive within 2–4 business days after dispatch.',
      },
      {
        question: 'Can I include a personalised gift note or request custom colours?',
        answer:
          'Yes! You can add a gift note in the checkout order notes at no extra cost, or order a bespoke piece in their exact interior colours starting from AU$45 (5–10 business day custom turnaround).',
      },
    ],
    ctaLabel: 'Send a Gift Hint or Build a Custom Gift',
    ctaTarget: 'hint',
  },
  {
    slug: 'nursery-wall-decor-feather-free-vs-dreamcatcher',
    title:
      'Nursery & Kids Room Wall Decor: Feather-Free Macrame Arches vs. Dreamcatchers',
    shortTitle: 'Nursery Decor: Feather-Free vs. Dreamcatchers',
    metaTitle:
      "Nursery Wall Decor: Feather-Free Macrame vs Dreamcatchers | Tam's Dream World",
    metaDescription:
      'Compare feather-free macrame arches, woven owls, and pastel dreamcatchers for Australian nurseries and kids rooms—plus safe wall placement tips for cots and change tables.',
    category: 'Nursery & Kids Rooms',
    readTime: '5 min read',
    publishedDate: '2026-12-14',
    heroSummary:
      'Choosing calming wall texture for a baby nursery or toddler bedroom comes down to texture preference, allergy/dust ease, and smart safe placement well out of reach of little hands.',
    recommendedSlugs: [
      'rainbow-tassel-macrame-arch',
      'white-owl-macrame-wall-hanging',
      'blush-pink-star-macrame-dreamcatcher',
      'pastel-crescent-moon-dreamcatcher',
    ],
    sections: [
      {
        heading: '1. Feather-Free Macrame Wall Hangings: Tactile, Crisp & Ultra-Low Maintenance',
        paragraphs: [
          'Many parents designing modern Australian nurseries prefer feather-free cotton cord designs for crisp visual lines and easy occasional dusting. Pieces like the Rainbow Tassel Macrame Arch (AU$46) and White Owl Macrame Wall Hanging (AU$49) deliver rich handcrafted warmth using soft cotton cord, braided arches, and timber beads—with zero feathers.',
          'Gender-neutral ivory, warm beige, and soft rainbow tassels also transition gracefully from a newborn nursery into a toddler or primary-school bedroom without feeling outgrown.',
        ],
      },
      {
        heading: '2. Pastel & Celestial Dreamcatchers: Whimsical Movement & Soft Colour',
        paragraphs: [
          'If you love gentle movement and classic storybook whimsy, pastel crescent moons and five-point stars bring dreamy softness to blank walls. Tamra uses cruelty-free faux feathers paired with cotton macrame webbing in whisper-soft palettes.',
          'Top favourites for baby showers include the Blush Pink Star Macrame Dreamcatcher (AU$47), Pastel Crescent Moon Dreamcatcher (AU$47), and Sky Mist Pastel Blue Dreamcatcher (AU$45).',
        ],
        bullets: [
          'Choose Feather-Free Macrame if you want structured silhouettes, easy wipe/brush upkeep, and gender-neutral longevity.',
          'Choose Pastel Dreamcatchers if you want airy movement, celestial star/moon frames, and soft blush, mint, or lavender hues.',
        ],
      },
      {
        heading: '3. Essential Nursery Safety Placement Guidelines',
        paragraphs: [
          'All handmade dream catchers, macrame wall hangings, and crystal sun catchers are decorative wall or window hangings only—never toys—and contain small beads and cords.',
          'Always mount nursery wall decor securely on an opposite accent wall, above a tall dresser (with clearance), or beside a feeding chair—never directly over a cot, bassinet, or change table where a curious toddler could tug cords or knock hardware loose.',
        ],
        tip: 'Want to check how a 70cm macrame arch or pastel crescent moon looks above a nursery dresser before buying? Select the Pastel Nursery Nook backdrop in our interactive Room Visualizer.',
      },
    ],
    faqs: [
      {
        question: 'Are the feathers on Tamra’s dreamcatchers real or faux?',
        answer:
          'Tamra crafts her pastel and boho dreamcatchers with soft faux feathers and cotton macrame cords so pieces stay lightweight, consistent in colour, and easy to care for indoors.',
      },
      {
        question: 'Can Tamra make a custom nursery piece in our exact bedding colours?',
        answer:
          'Absolutely—custom macrame wall hangings and dreamcatchers start from AU$45 and can be tailored to sage, dusty rose, oat linen, sky blue, or rainbow nursery palettes in 5–10 business days.',
      },
    ],
    ctaLabel: 'Test Pieces in the Pastel Nursery Visualizer',
    ctaTarget: 'visualizer',
  },
  {
    slug: 'how-to-choose-dreamcatcher-size-for-wall',
    title:
      'Dreamcatcher Size Guide: How to Measure 32cm to 80cm Drops for Your Wall',
    shortTitle: 'Dreamcatcher Size Guide (32cm–80cm Drops)',
    metaTitle:
      "Dreamcatcher Size Guide: 32cm to 80cm Drops | Tam's Dream World",
    metaDescription:
      'Learn how to measure total drop length and hoop width (32cm to 80cm) so your handmade dreamcatcher or crystal suncatcher fits beds, windows, and feature walls proportionally.',
    category: 'Sizing & Styling',
    readTime: '4 min read',
    publishedDate: '2026-12-14',
    heroSummary:
      'Online wall decor can look larger or smaller than expected without a tape measure. Here is how Tamra’s exact 32cm to 80cm total drops proportion across Australian windows, bedside nooks, queen bedheads, and lounge walls.',
    recommendedSlugs: [
      'golden-mini-tree-of-life-suncatcher',
      'ivory-boho-circle-dreamcatcher',
      'crimson-twin-double-hoop-dreamcatcher',
      'blush-pink-triple-hoop-dreamcatcher',
    ],
    sections: [
      {
        heading: '1. Understanding "Total Drop" vs. "Hoop Width"',
        paragraphs: [
          'Every product at Tam’s Dream World lists two exact measurements: the hoop or frame diameter (for example, a 20cm circle or 22cm star) and the total drop length measured from the top hanging loop right down to the tip of the lowest feather, tassel, or crystal prism.',
          'Because flowing feathers and macrame fringes add dramatic vertical elegance, total drop is the key number to measure on your wall before choosing a nail height.',
        ],
      },
      {
        heading: '2. Quick Cheat Sheet: 32cm to 80cm Drop Tiers',
        paragraphs: [
          'Use these four size brackets to match your wall space effortlessly:',
        ],
        bullets: [
          '32cm – 48cm (Crystal Window Suncatchers): Petite 7cm–14cm frames tailored for sunny window panes, reading corners, study nooks, and layered window trios.',
          '55cm – 70cm (Single-Hoop Dreamcatchers): Classic 20cm–22cm hoops ideal beside a mirror, flanking a queen bedhead, above a nursery chest of drawers, or anchoring a narrow hallway wall.',
          '72cm – 75cm (Crescent Moons, Owls & Double Hoops): Slightly fuller silhouettes with cascading beads and webbed tails—great as solo focal points on bedroom feature walls.',
          '78cm – 80cm (Triple-Hoop & Statement Drops): Grand tiered pieces like the Blush Pink Triple-Hoop (80cm) and Desert Trio Triple-Hoop (80cm) built to command wide spaces above queen/king beds and three-seater lounges.',
        ],
      },
      {
        heading: '3. The Two-Thirds Rule Above Bedheads & Sofas',
        paragraphs: [
          'When hanging a single dreamcatcher above a bedhead or lounge, leave roughly 20cm to 30cm of breathing room between the top of the cushions/bedhead and the lowest feather tip so pillows never brush against the tassels.',
          'On a wide king bed or three-seater sofa wall, either choose a 78cm–80cm triple-hoop statement piece or flank a central 70cm dreamcatcher with two lightweight 40cm crystal suncatchers on nearby windows for balanced visual flow.',
        ],
        tip: 'No tape measure handy? Open our Interactive Room Visualizer to drag any of Tamra’s 48 pieces onto a calibrated bedhead, lounge, or window backdrop—or upload a quick photo of your own wall.',
      },
    ],
    faqs: [
      {
        question: 'Does the listed total drop include the top hanging loop?',
        answer:
          'Yes—total drop measurements cover the full vertical hang from the top hanging loop to the bottom tip of the feathers, tassels, or crystal prism (plus or minus 2–3cm for handmade natural variation).',
      },
      {
        question: 'What hook or nail should I use to hang a 70cm–80cm dreamcatcher?',
        answer:
          'Because cotton cord, faux feathers, and lightweight hoops weigh very little, a standard small picture nail or 1kg adhesive wall hook holds even an 80cm triple-hoop piece cleanly.',
      },
    ],
    ctaLabel: 'Open the Calibrated Room Wall Visualizer',
    ctaTarget: 'visualizer',
  },
];

export function findSeoGuideBySlug(slug: string): SeoGuideArticle | undefined {
  const clean = slug.replace(/^\/+|\/+$/g, '').toLowerCase();
  return SEO_GUIDES.find((g) => g.slug === clean);
}

export function getRecommendedProductsForGuide(
  guide: SeoGuideArticle,
  products: Product[],
): Product[] {
  const bySlug = new Map(products.map((p) => [getProductSlug(p), p]));
  const result: Product[] = [];
  for (const slug of guide.recommendedSlugs) {
    const match = bySlug.get(slug);
    if (match) result.push(match);
  }
  return result.length > 0 ? result : products.slice(0, 4);
}
