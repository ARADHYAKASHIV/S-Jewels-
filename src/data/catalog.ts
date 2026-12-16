export type FinishId =
  | '925_silver'
  | 'gold_vermeil'
  | 'rose_vermeil'
  | 'two_tone';

export type StoneId =
  | 'clear_diamond'
  | 'pink_tourmaline'
  | 'aquamarine'
  | 'emerald'
  | 'ruby'
  | 'sapphire'
  | 'champagne_citrine';

export type JewelryCategory = 'pendant' | 'ring' | 'bracelet' | 'earring';

export type GeometryType =
  | 'celeste_halo'
  | 'celeste_spark'
  | 'celestial_bloom'
  | 'everlasting_love'
  | 'pure_love'
  | 'eternal_heart'
  | 'solenne_halo_ring'
  | 'vela_eternity_band'
  | 'lien_tennis_bracelet'
  | 'halo_hoop_earrings';

export type PieceAvailability = 'in_stock' | 'made_to_order';

export type CameraPresetKey = 'front' | 'side' | 'crown';

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

export interface FinishOption {
  id: FinishId;
  label: string;
  shortLabel: string;
  swatchHex: string;
  accentHex?: string;
  surchargeInr: number;
}

export interface StoneOption {
  id: StoneId;
  label: string;
  swatchHex: string;
  surchargeInr: number;
}

export interface CategoryOption {
  id: JewelryCategory;
  label: string;
  pluralLabel: string;
}

export interface CatalogPiece {
  id: string;
  slug: string;
  name: string;
  category: JewelryCategory;
  basePriceInr: number;
  compareAtPriceInr?: number;
  badge?: string;
  availability: PieceAvailability;
  leadTimeLabel?: string;
  subtitle: string;
  description: string;
  sizes: readonly string[];
  defaultFinish: FinishId;
  defaultStone: StoneId;
  cameraPresets: Record<CameraPresetKey, CameraPreset>;
  geometryType: GeometryType;
  modelUrl?: string;
}

export const FINISHES: readonly FinishOption[] = [
  {
    id: '925_silver',
    label: '925 Rhodium Silver',
    shortLabel: '925 Silver',
    swatchHex: '#E6E8EC',
    surchargeInr: 0,
  },
  {
    id: 'gold_vermeil',
    label: '18k Gold Vermeil',
    shortLabel: 'Gold Vermeil',
    swatchHex: '#E3BE6B',
    surchargeInr: 400,
  },
  {
    id: 'rose_vermeil',
    label: '18k Rose Gold Vermeil',
    shortLabel: 'Rose Vermeil',
    swatchHex: '#DF9E8E',
    surchargeInr: 400,
  },
  {
    id: 'two_tone',
    label: 'Two-Tone Silver & Gold',
    shortLabel: 'Two-Tone',
    swatchHex: '#E6E8EC',
    accentHex: '#E3BE6B',
    surchargeInr: 400,
  },
] as const;

export const STONES: readonly StoneOption[] = [
  {
    id: 'clear_diamond',
    label: 'Clear Diamond',
    swatchHex: '#F8FAFF',
    surchargeInr: 0,
  },
  {
    id: 'pink_tourmaline',
    label: 'Pink Tourmaline',
    swatchHex: '#E96A9B',
    surchargeInr: 300,
  },
  {
    id: 'aquamarine',
    label: 'Aquamarine',
    swatchHex: '#7FD4E6',
    surchargeInr: 300,
  },
  {
    id: 'emerald',
    label: 'Emerald',
    swatchHex: '#1F9D68',
    surchargeInr: 300,
  },
  {
    id: 'ruby',
    label: 'Ruby',
    swatchHex: '#C82349',
    surchargeInr: 300,
  },
  {
    id: 'sapphire',
    label: 'Sapphire',
    swatchHex: '#2B5CC9',
    surchargeInr: 300,
  },
  {
    id: 'champagne_citrine',
    label: 'Champagne Citrine',
    swatchHex: '#E3B05C',
    surchargeInr: 300,
  },
] as const;

export const FINISH_BY_ID: Record<FinishId, FinishOption> = Object.fromEntries(
  FINISHES.map((finish) => [finish.id, finish]),
) as Record<FinishId, FinishOption>;

export const STONE_BY_ID: Record<StoneId, StoneOption> = Object.fromEntries(
  STONES.map((stone) => [stone.id, stone]),
) as Record<StoneId, StoneOption>;

export const CATEGORIES: readonly CategoryOption[] = [
  { id: 'pendant', label: 'Pendant', pluralLabel: 'Pendants' },
  { id: 'ring', label: 'Ring', pluralLabel: 'Rings' },
  { id: 'bracelet', label: 'Bracelet', pluralLabel: 'Bracelets' },
  { id: 'earring', label: 'Earring', pluralLabel: 'Earrings' },
] as const;

const PENDANT_CAMERA_PRESETS: Record<CameraPresetKey, CameraPreset> = {
  front: { position: [0, 0.15, 3.4], target: [0, 0, 0] },
  side: { position: [2.7, 0.2, 2.0], target: [0, 0, 0] },
  crown: { position: [0, 0.35, 1.9], target: [0, -0.05, 0] },
};

const RING_CAMERA_PRESETS: Record<CameraPresetKey, CameraPreset> = {
  front: { position: [0, 0.45, 2.9], target: [0, 0.05, 0] },
  side: { position: [2.5, 0.35, 1.5], target: [0, 0.05, 0] },
  crown: { position: [0.1, 1.65, 1.35], target: [0, 0.2, 0] },
};

const BRACELET_CAMERA_PRESETS: Record<CameraPresetKey, CameraPreset> = {
  front: { position: [0, 0.65, 3.5], target: [0, 0, 0] },
  side: { position: [2.9, 0.5, 1.8], target: [0, 0, 0] },
  crown: { position: [0, 1.75, 1.65], target: [0, 0.05, 0] },
};

const EARRING_CAMERA_PRESETS: Record<CameraPresetKey, CameraPreset> = {
  front: { position: [0, 0.15, 3.0], target: [0, 0, 0] },
  side: { position: [2.4, 0.2, 1.7], target: [0, 0, 0] },
  crown: { position: [0.2, 0.45, 1.85], target: [0, 0, 0] },
};

const PENDANT_SIZES = ['16"', '18"', '20"'] as const;
const RING_SIZES = ['48', '50', '52', '54', '56', '58'] as const;
const BRACELET_SIZES = ['S (16cm)', 'M (17.5cm)', 'L (19cm)'] as const;
const EARRING_SIZES = ['One Size'] as const;

export const CATALOG_PIECES: readonly CatalogPiece[] = [
  {
    id: 'celeste-halo',
    slug: 'celeste-halo',
    name: 'Celeste Halo',
    category: 'pendant',
    basePriceInr: 2999,
    availability: 'in_stock',
    subtitle: 'Signature Pavé Halo Medallion',
    description:
      'A layered circular beveled halo crafted in hallmarked 925 sterling silver, hand-set with 16 micro-prong pavé stones, a tapered bail, and a fine cable chain.',
    sizes: PENDANT_SIZES,
    defaultFinish: '925_silver',
    defaultStone: 'clear_diamond',
    cameraPresets: PENDANT_CAMERA_PRESETS,
    geometryType: 'celeste_halo',
  },
  {
    id: 'celeste-silver-spark',
    slug: 'celeste-silver-spark',
    name: 'Celeste Silver Spark',
    category: 'pendant',
    basePriceInr: 2999,
    compareAtPriceInr: 4499,
    badge: 'Sale',
    availability: 'in_stock',
    subtitle: 'Crescent Knot & Solitaire Drop',
    description:
      'A swept sterling silver crescent bar anchored by a sculpted knot center and a luminous suspended solitaire drop built to catch every shift of light.',
    sizes: PENDANT_SIZES,
    defaultFinish: '925_silver',
    defaultStone: 'clear_diamond',
    cameraPresets: PENDANT_CAMERA_PRESETS,
    geometryType: 'celeste_spark',
  },
  {
    id: 'celestial-bloom',
    slug: 'celestial-bloom',
    name: 'Celestial Bloom',
    category: 'pendant',
    basePriceInr: 2999,
    availability: 'in_stock',
    subtitle: 'Botanical Open-Wreath Pendant',
    description:
      'An open floral square-wreath frame sculpted with organic silver leaf petals and clustered faceted accent stones for understated everyday radiance.',
    sizes: PENDANT_SIZES,
    defaultFinish: '925_silver',
    defaultStone: 'clear_diamond',
    cameraPresets: PENDANT_CAMERA_PRESETS,
    geometryType: 'celestial_bloom',
  },
  {
    id: 'everlasting-love',
    slug: 'everlasting-love',
    name: 'Everlasting Love',
    category: 'pendant',
    basePriceInr: 2999,
    availability: 'in_stock',
    subtitle: 'Graduated Pavé Open Heart',
    description:
      'A fluid sculpted open-heart silhouette studded with graduated hand-set pavé stones and suspended from a crisp carabiner bail in pure 925 sterling silver.',
    sizes: PENDANT_SIZES,
    defaultFinish: '925_silver',
    defaultStone: 'clear_diamond',
    cameraPresets: PENDANT_CAMERA_PRESETS,
    geometryType: 'everlasting_love',
  },
  {
    id: 'pure-love',
    slug: 'pure-love',
    name: 'Pure Love',
    category: 'pendant',
    basePriceInr: 2999,
    availability: 'in_stock',
    subtitle: 'Mirrored Heart & Pavé Bail',
    description:
      'A sleek mirrored open-heart contour finished with high-polish anti-tarnish rhodium and suspended from a five-stone pavé bail.',
    sizes: PENDANT_SIZES,
    defaultFinish: '925_silver',
    defaultStone: 'clear_diamond',
    cameraPresets: PENDANT_CAMERA_PRESETS,
    geometryType: 'pure_love',
  },
  {
    id: 'eternal-heart',
    slug: 'eternal-heart',
    name: 'Eternal Heart',
    category: 'pendant',
    basePriceInr: 2999,
    compareAtPriceInr: 4499,
    badge: 'Made to Order',
    availability: 'made_to_order',
    leadTimeLabel: 'Ships in 7–10 days',
    subtitle: 'Asymmetric Twin-Arc Silhouette',
    description:
      'An asymmetric twin-arc heart crafted to order by our silver artisans, pairing architectural curves with custom gemstone and vermeil pairings.',
    sizes: PENDANT_SIZES,
    defaultFinish: '925_silver',
    defaultStone: 'clear_diamond',
    cameraPresets: PENDANT_CAMERA_PRESETS,
    geometryType: 'eternal_heart',
  },
  {
    id: 'solenne-halo-ring',
    slug: 'solenne-halo-ring',
    name: 'Solenne Halo Ring',
    category: 'ring',
    basePriceInr: 3499,
    availability: 'in_stock',
    subtitle: 'Cathedral Cushion Halo Ring',
    description:
      'A comfort-fit 925 sterling silver shank rising into sculpted cathedral shoulders, crowning a four-prong cushion-cut center stone framed by a 12-stone halo.',
    sizes: RING_SIZES,
    defaultFinish: '925_silver',
    defaultStone: 'clear_diamond',
    cameraPresets: RING_CAMERA_PRESETS,
    geometryType: 'solenne_halo_ring',
  },
  {
    id: 'vela-eternity-band',
    slug: 'vela-eternity-band',
    name: 'Vela Eternity Band',
    category: 'ring',
    basePriceInr: 2799,
    availability: 'in_stock',
    subtitle: 'Full-Circle Shared-Prong Band',
    description:
      'A continuous 360-degree eternity band set with 20 faceted brilliant stones in low-profile shared prongs and stamped with an inner 925 hallmark.',
    sizes: RING_SIZES,
    defaultFinish: '925_silver',
    defaultStone: 'clear_diamond',
    cameraPresets: RING_CAMERA_PRESETS,
    geometryType: 'vela_eternity_band',
  },
  {
    id: 'lien-tennis-bracelet',
    slug: 'lien-tennis-bracelet',
    name: 'Lien Tennis Bracelet',
    category: 'bracelet',
    basePriceInr: 4999,
    compareAtPriceInr: 5999,
    badge: 'Sale',
    availability: 'in_stock',
    subtitle: '28-Link Articulated Tennis Line',
    description:
      'Twenty-eight articulated four-prong basket links in 925 sterling silver, individually set with brilliant stones and secured by a flush double-safety clasp.',
    sizes: BRACELET_SIZES,
    defaultFinish: '925_silver',
    defaultStone: 'clear_diamond',
    cameraPresets: BRACELET_CAMERA_PRESETS,
    geometryType: 'lien_tennis_bracelet',
  },
  {
    id: 'halo-hoop-earrings',
    slug: 'halo-hoop-earrings',
    name: 'Halo Hoop Earrings',
    category: 'earring',
    basePriceInr: 2499,
    availability: 'in_stock',
    subtitle: 'Hinged Pavé Huggie Pair',
    description:
      'A matched pair of hinged sterling silver huggie hoops accented with front-facing channel-set pavé stones and precision click-lock clasps.',
    sizes: EARRING_SIZES,
    defaultFinish: '925_silver',
    defaultStone: 'clear_diamond',
    cameraPresets: EARRING_CAMERA_PRESETS,
    geometryType: 'halo_hoop_earrings',
  },
] as const;

export function getPieceById(
  id?: string,
  fallbackId = 'celestial-bloom',
): CatalogPiece {
  if (id) {
    const found = CATALOG_PIECES.find((piece) => piece.id === id);
    if (found) {
      return found;
    }
  }
  return (
    CATALOG_PIECES.find((piece) => piece.id === fallbackId) ?? CATALOG_PIECES[0]
  );
}
