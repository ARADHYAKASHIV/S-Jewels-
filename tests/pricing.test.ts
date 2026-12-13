import { describe, it, expect } from 'vitest';
import {
  CATALOG_PIECES,
  FINISHES,
  STONES,
  CATEGORIES,
} from '../src/data/catalog';
import { calculatePiecePricing, formatInr } from '../src/lib/pricing';
import { BRAND_CONFIG } from '../src/config/brand';

describe('brand config', () => {
  it('exposes S JEWELL brand constants and fallback contact details', () => {
    expect(BRAND_CONFIG.name).toBe('S JEWELL');
    expect(BRAND_CONFIG.tagline).toBe('ELEGANCE THAT SPEAKS IN SILVER.');
    expect(BRAND_CONFIG.email).toBe('sjewell.ecom@gmail.com');
    expect(BRAND_CONFIG.locale).toBe('en-IN');
    expect(BRAND_CONFIG.currency).toBe('INR');
    expect(BRAND_CONFIG.currencySymbol).toBe('₹');
    expect(BRAND_CONFIG.whatsappNumber.length).toBeGreaterThanOrEqual(10);
  });
});

describe('catalog and pricing', () => {
  it('contains 10 pieces spanning pendant, ring, bracelet, and earring', () => {
    expect(CATALOG_PIECES).toHaveLength(10);
    const categories = new Set(CATALOG_PIECES.map((p) => p.category));
    expect(categories).toEqual(new Set(['pendant', 'ring', 'bracelet', 'earring']));
    expect(CATEGORIES).toHaveLength(4);

    const eternal = CATALOG_PIECES.find((p) => p.id === 'eternal-heart');
    expect(eternal?.availability).toBe('made_to_order');
    expect(eternal?.leadTimeLabel).toBe('Ships in 7–10 days');
    expect(eternal?.badge).toBe('Made to Order');
  });

  it('defines 4 finishes, 7 stones, and complete piece metadata', () => {
    expect(FINISHES).toHaveLength(4);
    expect(STONES).toHaveLength(7);

    for (const piece of CATALOG_PIECES) {
      expect(piece.defaultFinish).toBe('925_silver');
      expect(piece.defaultStone).toBe('clear_diamond');
      expect(piece.subtitle.length).toBeGreaterThan(0);
      expect(piece.description.length).toBeGreaterThan(0);
      expect(piece.sizes.length).toBeGreaterThan(0);
      expect(piece.cameraPresets.front).toBeDefined();
      expect(piece.cameraPresets.side).toBeDefined();
      expect(piece.cameraPresets.crown).toBeDefined();
    }
  });

  it('applies +400 vermeil and +300 colored stone surcharges to unit and compareAt prices', () => {
    const spark = CATALOG_PIECES.find((p) => p.id === 'celeste-silver-spark')!;
    const base = calculatePiecePricing(spark, '925_silver', 'clear_diamond');
    expect(base.unitPriceInr).toBe(2999);
    expect(base.compareAtPriceInr).toBe(4499);
    expect(base.finishSurchargeInr).toBe(0);
    expect(base.stoneSurchargeInr).toBe(0);

    const custom = calculatePiecePricing(spark, 'gold_vermeil', 'emerald');
    expect(custom.unitPriceInr).toBe(3699);
    expect(custom.compareAtPriceInr).toBe(5199);
    expect(custom.finishSurchargeInr).toBe(400);
    expect(custom.stoneSurchargeInr).toBe(300);
    expect(formatInr(3699)).toBe('₹3,699');
  });

  it('keeps compareAtPriceInr undefined when piece has no compare-at price and applies surcharges across all non-base options', () => {
    const halo = CATALOG_PIECES.find((p) => p.id === 'celeste-halo')!;
    const twoToneRuby = calculatePiecePricing(halo, 'two_tone', 'ruby');
    expect(twoToneRuby.unitPriceInr).toBe(3699);
    expect(twoToneRuby.compareAtPriceInr).toBeUndefined();
    expect(twoToneRuby.finishSurchargeInr).toBe(400);
    expect(twoToneRuby.stoneSurchargeInr).toBe(300);

    const roseOnly = calculatePiecePricing(halo, 'rose_vermeil', 'clear_diamond');
    expect(roseOnly.unitPriceInr).toBe(3399);

    const stoneOnly = calculatePiecePricing(halo, '925_silver', 'champagne_citrine');
    expect(stoneOnly.unitPriceInr).toBe(3299);
  });
});
