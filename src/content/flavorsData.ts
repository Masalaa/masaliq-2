export type SpiceIconKey =
  | 'cinnamon'
  | 'star-anise'
  | 'cloves'
  | 'peppercorns'
  | 'nutmeg'
  | 'turmeric-root'
  | 'powder-mist'
  | 'curcumin'
  | 'rhizome'
  | 'red-chilli'
  | 'chilli-flakes'
  | 'crimson-dust'
  | 'dried-pod'
  | 'coriander-seeds'
  | 'cilantro'
  | 'citrus'
  | 'golden-grind'
  | 'cardamom-pod'
  | 'black-seeds'
  | 'botanical-mist'
  | 'green-husk';

export interface IngredientConfig {
  id: string;
  label: string;
  image: string;
  icon: SpiceIconKey;
  side: 'left' | 'right';
  /** Desktop 3D explosion offset (world units are scaled in FlavorShowcase) */
  x: number;
  y: number;
  rotate: number;
  scale: number;
  /** Compact mobile explosion offset (< 768px) */
  mobileX: number;
  mobileY: number;
  mobileScale: number;
}

export interface FlavorConfig {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  packBadge: string;
  tagline: string;
  category: 'single-origin' | 'signature-blend';
  price: number;
  weight: string;
  origin: string;
  story: string;
  notes: { heat: number; aroma: number; earthiness: number };
  glowColor: string;
  accentColor: string;
  pouchImage: string;
  powderImage: string;
  ingredients: IngredientConfig[];
}

export const SIGNATURE_BOX = {
  id: 'signature-5-spice-box',
  name: 'The 5-Spice Signature Tasting Box',
  oneTimePrice: 48,
  subscribePrice: 40.8,
  weight: '5 × 3.5 oz (17.5 oz total)',
  image: '/spices/garam-masala/pouch.webp',
  description:
    'All five small-batch Kerala favourites — Garam Masala, Turmeric Powder, Chilli Powder, Coriander Powder, and Cardamom — nestled in a gift-ready matte obsidian tasting box.',
} as const;

export const FLAVORS: FlavorConfig[] = [
  {
    id: 'garam-masala',
    slug: 'garam-masala',
    name: 'Garam Masala',
    shortName: 'Garam Masala',
    packBadge: 'Authentic Blend',
    tagline: 'Warm, Woody & Aromatic',
    category: 'signature-blend',
    price: 12,
    weight: '3.5 oz / 100g',
    origin: 'Idukki & Wayanad, Kerala',
    story:
      'A classic six-spice house blend slow-toasted in small batches to lock in essential oils of Ceylon cinnamon, green cardamom, star anise, clove, black peppercorn, and whole nutmeg.',
    notes: { heat: 3, aroma: 5, earthiness: 4 },
    glowColor: '#C98A2E',
    accentColor: '#D4AF37',
    pouchImage: '/spices/garam-masala/pouch.webp',
    powderImage: '/spices/garam-masala/powder.webp',
    ingredients: [
      {
        id: 'gm-1',
        label: 'Ceylon Cinnamon',
        image: '/spices/garam-masala/spice-1.webp',
        icon: 'cinnamon',
        side: 'left',
        x: -222,
        y: -118,
        rotate: -10,
        scale: 1.08,
        mobileX: -124,
        mobileY: -102,
        mobileScale: 0.78,
      },
      {
        id: 'gm-3',
        label: 'Cloves',
        image: '/spices/garam-masala/spice-3.webp',
        icon: 'cloves',
        side: 'left',
        x: -242,
        y: -4,
        rotate: -6,
        scale: 0.94,
        mobileX: -138,
        mobileY: -6,
        mobileScale: 0.68,
      },
      {
        id: 'gm-4',
        label: 'Black Peppercorns',
        image: '/spices/garam-masala/spice-4.webp',
        icon: 'peppercorns',
        side: 'left',
        x: -214,
        y: 112,
        rotate: 8,
        scale: 0.98,
        mobileX: -116,
        mobileY: 114,
        mobileScale: 0.72,
      },
      {
        id: 'gm-2',
        label: 'Star Anise',
        image: '/spices/garam-masala/spice-2.webp',
        icon: 'star-anise',
        side: 'right',
        x: 222,
        y: -118,
        rotate: 12,
        scale: 1.08,
        mobileX: 124,
        mobileY: -102,
        mobileScale: 0.78,
      },
      {
        id: 'gm-5',
        label: 'Cardamom Pods',
        image: '/spices/garam-masala/spice-5.webp',
        icon: 'cardamom-pod',
        side: 'right',
        x: 242,
        y: 0,
        rotate: 10,
        scale: 0.92,
        mobileX: 138,
        mobileY: -6,
        mobileScale: 0.68,
      },
      {
        id: 'gm-6',
        label: 'Nutmeg',
        image: '/spices/garam-masala/spice-6.webp',
        icon: 'nutmeg',
        side: 'right',
        x: 214,
        y: 112,
        rotate: -10,
        scale: 0.94,
        mobileX: 116,
        mobileY: 114,
        mobileScale: 0.72,
      },
    ],
  },
  {
    id: 'turmeric',
    slug: 'turmeric',
    name: 'Turmeric Powder',
    shortName: 'Turmeric',
    packBadge: 'Pure & Natural',
    tagline: 'Earthy & Sun-Cured',
    category: 'single-origin',
    price: 10,
    weight: '3.5 oz / 100g',
    origin: 'Alleppey, Kerala',
    story:
      'Deep amber Alleppey turmeric roots boiled gently, sun-cured on bamboo mats, and cold-milled into a velvety golden powder celebrated for its warm aroma and natural richness.',
    notes: { heat: 1, aroma: 4, earthiness: 5 },
    glowColor: '#E8A317',
    accentColor: '#E8A317',
    pouchImage: '/spices/turmeric/pouch.webp',
    powderImage: '/spices/turmeric/powder.webp',
    ingredients: [
      {
        id: 'tm-1',
        label: 'Raw Alleppey Root',
        image: '/spices/turmeric/spice-1.webp',
        icon: 'turmeric-root',
        side: 'left',
        x: -224,
        y: -92,
        rotate: -10,
        scale: 1.04,
        mobileX: -124,
        mobileY: -94,
        mobileScale: 0.78,
      },
      {
        id: 'tm-3',
        label: 'Curcumin Rich',
        image: '/spices/turmeric/spice-3.webp',
        icon: 'curcumin',
        side: 'left',
        x: -220,
        y: 90,
        rotate: -4,
        scale: 1.0,
        mobileX: -122,
        mobileY: 82,
        mobileScale: 0.76,
      },
      {
        id: 'tm-2',
        label: 'Golden Powder Mist',
        image: '/spices/turmeric/spice-2.webp',
        icon: 'powder-mist',
        side: 'right',
        x: 224,
        y: -96,
        rotate: 8,
        scale: 1.08,
        mobileX: 124,
        mobileY: -92,
        mobileScale: 0.8,
      },
      {
        id: 'tm-4',
        label: 'Sun-Cured Rhizome',
        image: '/spices/turmeric/spice-4.webp',
        icon: 'rhizome',
        side: 'right',
        x: 220,
        y: 86,
        rotate: 10,
        scale: 1.02,
        mobileX: 122,
        mobileY: 82,
        mobileScale: 0.76,
      },
    ],
  },
  {
    id: 'chilli',
    slug: 'chilli',
    name: 'Chilli Powder',
    shortName: 'Chilli',
    packBadge: 'Rich & Spicy',
    tagline: 'Bold, Vibrant Heat',
    category: 'single-origin',
    price: 11,
    weight: '3.5 oz / 100g',
    origin: 'Malabar Coast & Kashmir Select',
    story:
      'Sun-dried whole red chillies paired with aromatic Kashmiri pods for radiant crimson colour, bright fruit notes, and a lingering, balanced heat that never overwhelms a dish.',
    notes: { heat: 5, aroma: 4, earthiness: 3 },
    glowColor: '#B5281C',
    accentColor: '#D64538',
    pouchImage: '/spices/chilli/pouch.webp',
    powderImage: '/spices/chilli/powder.webp',
    ingredients: [
      {
        id: 'ch-1',
        label: 'Whole Red Chillies',
        image: '/spices/chilli/spice-1.webp',
        icon: 'red-chilli',
        side: 'left',
        x: -220,
        y: -94,
        rotate: -12,
        scale: 1.08,
        mobileX: -122,
        mobileY: -94,
        mobileScale: 0.8,
      },
      {
        id: 'ch-2',
        label: 'Crushed Flakes',
        image: '/spices/chilli/spice-2.webp',
        icon: 'chilli-flakes',
        side: 'left',
        x: -224,
        y: 86,
        rotate: -6,
        scale: 1.02,
        mobileX: -122,
        mobileY: 84,
        mobileScale: 0.78,
      },
      {
        id: 'ch-4',
        label: 'Kashmiri Chillies',
        image: '/spices/chilli/spice-4.webp',
        icon: 'dried-pod',
        side: 'right',
        x: 218,
        y: -92,
        rotate: 10,
        scale: 1.06,
        mobileX: 122,
        mobileY: -92,
        mobileScale: 0.78,
      },
      {
        id: 'ch-3',
        label: 'Crimson Spice Mist',
        image: '/spices/chilli/spice-3.webp',
        icon: 'crimson-dust',
        side: 'right',
        x: 224,
        y: 86,
        rotate: 8,
        scale: 1.12,
        mobileX: 122,
        mobileY: 84,
        mobileScale: 0.8,
      },
    ],
  },
  {
    id: 'coriander',
    slug: 'coriander',
    name: 'Coriander Powder',
    shortName: 'Coriander',
    packBadge: 'Aromatic & Fresh',
    tagline: 'Bright & Citrusy',
    category: 'single-origin',
    price: 9.5,
    weight: '3.5 oz / 100g',
    origin: 'Southern India Small-Batch Harvest',
    story:
      'Plump, light-roasted coriander seeds stone-ground immediately before sealing, revealing crisp citrus peel, floral cilantro notes, and a warm nutty finish.',
    notes: { heat: 1, aroma: 5, earthiness: 4 },
    glowColor: '#A88446',
    accentColor: '#C5A263',
    pouchImage: '/spices/coriander/pouch.webp',
    powderImage: '/spices/coriander/powder.webp',
    ingredients: [
      {
        id: 'co-1',
        label: 'Roasted Seeds',
        image: '/spices/coriander/spice-1.webp',
        icon: 'coriander-seeds',
        side: 'left',
        x: -222,
        y: -94,
        rotate: -8,
        scale: 1.02,
        mobileX: -124,
        mobileY: -94,
        mobileScale: 0.76,
      },
      {
        id: 'co-3',
        label: 'Warm Citrus',
        image: '/spices/coriander/spice-3.webp',
        icon: 'citrus',
        side: 'left',
        x: -220,
        y: 86,
        rotate: -10,
        scale: 1.02,
        mobileX: -122,
        mobileY: 82,
        mobileScale: 0.76,
      },
      {
        id: 'co-2',
        label: 'Fresh Cilantro Notes',
        image: '/spices/coriander/spice-2.webp',
        icon: 'cilantro',
        side: 'right',
        x: 220,
        y: -94,
        rotate: 10,
        scale: 1.02,
        mobileX: 122,
        mobileY: -92,
        mobileScale: 0.76,
      },
      {
        id: 'co-4',
        label: 'Golden Fine Grind',
        image: '/spices/coriander/spice-4.webp',
        icon: 'golden-grind',
        side: 'right',
        x: 224,
        y: 86,
        rotate: 8,
        scale: 1.04,
        mobileX: 122,
        mobileY: 82,
        mobileScale: 0.78,
      },
    ],
  },
  {
    id: 'cardamom',
    slug: 'cardamom',
    name: 'Cardamom',
    shortName: 'Cardamom',
    packBadge: 'Premium Quality',
    tagline: 'Sweet & Floral',
    category: 'single-origin',
    price: 14,
    weight: '2.5 oz / 70g',
    origin: 'Idukki Hills, Kerala',
    story:
      'Hand-picked emerald pods from Kerala’s misty high ranges — bursting with eucalyptus brightness, honeyed warmth, and fragrant black seeds prized in both chai and savoury curries.',
    notes: { heat: 1, aroma: 5, earthiness: 3 },
    glowColor: '#2E7D4F',
    accentColor: '#4BA16E',
    pouchImage: '/spices/cardamom/pouch.webp',
    powderImage: '/spices/cardamom/powder.webp',
    ingredients: [
      {
        id: 'cd-1',
        label: 'Idukki Green Pods',
        image: '/spices/cardamom/spice-1.webp',
        icon: 'cardamom-pod',
        side: 'left',
        x: -222,
        y: -94,
        rotate: -10,
        scale: 1.06,
        mobileX: -122,
        mobileY: -94,
        mobileScale: 0.78,
      },
      {
        id: 'cd-3',
        label: 'Botanical Mist',
        image: '/spices/cardamom/spice-3.webp',
        icon: 'botanical-mist',
        side: 'left',
        x: -220,
        y: 84,
        rotate: -6,
        scale: 1.04,
        mobileX: -122,
        mobileY: 82,
        mobileScale: 0.78,
      },
      {
        id: 'cd-2',
        label: 'Cracked Black Seeds',
        image: '/spices/cardamom/spice-2.webp',
        icon: 'black-seeds',
        side: 'right',
        x: 220,
        y: -92,
        rotate: 10,
        scale: 1.04,
        mobileX: 122,
        mobileY: -92,
        mobileScale: 0.78,
      },
      {
        id: 'cd-4',
        label: 'Aromatic Green Husk',
        image: '/spices/cardamom/spice-4.webp',
        icon: 'green-husk',
        side: 'right',
        x: 222,
        y: 86,
        rotate: 8,
        scale: 1.02,
        mobileX: 122,
        mobileY: 82,
        mobileScale: 0.76,
      },
    ],
  },
];
