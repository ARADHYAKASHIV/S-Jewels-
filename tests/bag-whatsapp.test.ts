import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { BRAND_CONFIG } from '../src/config/brand';
import { CATALOG_PIECES } from '../src/data/catalog';
import {
  BAG_STORAGE_KEY,
  buildBagItemKey,
  calculateBagSubtotalInr,
  useBagStore,
} from '../src/store/bag';
import {
  buildWhatsAppOrderUrl,
  formatOrderSummaryText,
  generateOrderReference,
} from '../src/lib/whatsapp';

const celesteHalo = CATALOG_PIECES.find((p) => p.id === 'celeste-halo')!;
const eternalHeart = CATALOG_PIECES.find((p) => p.id === 'eternal-heart')!;
const solenneRing = CATALOG_PIECES.find((p) => p.id === 'solenne-halo-ring')!;

describe('bag store (sjewell-bag-v1)', () => {
  const originalWhatsappEnv = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

  beforeEach(() => {
    window.localStorage.clear();
    useBagStore.getState().clearBag();
  });

  afterEach(() => {
    if (originalWhatsappEnv === undefined) {
      delete process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
    } else {
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = originalWhatsappEnv;
    }
    vi.restoreAllMocks();
  });

  it('builds deterministic variant keys and separates items by finish, stone, or size', () => {
    expect(buildBagItemKey('celeste-halo', '925_silver', 'clear_diamond', '18"')).toBe(
      'celeste-halo::925_silver::clear_diamond::18"',
    );

    const store = useBagStore.getState();
    store.addItem({
      piece: celesteHalo,
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: '16"',
    });
    store.addItem({
      piece: celesteHalo,
      finishId: 'gold_vermeil',
      stoneId: 'clear_diamond',
      size: '16"',
    });
    store.addItem({
      piece: celesteHalo,
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: '20"',
    });
    store.addItem({
      piece: celesteHalo,
      finishId: '925_silver',
      stoneId: 'emerald',
      size: '16"',
    });

    const items = useBagStore.getState().items;
    expect(items).toHaveLength(4);
    expect(items.map((item) => item.key)).toEqual([
      'celeste-halo::925_silver::clear_diamond::16"',
      'celeste-halo::gold_vermeil::clear_diamond::16"',
      'celeste-halo::925_silver::clear_diamond::20"',
      'celeste-halo::925_silver::emerald::16"',
    ]);
    // 2999 + 3399 + 2999 + 3299 = 12696
    expect(calculateBagSubtotalInr(items)).toBe(12696);
  });

  it('increments quantity for identical (productId, finishId, stoneId, size) and persists to localStorage', () => {
    const store = useBagStore.getState();
    store.addItem({
      piece: solenneRing,
      finishId: 'rose_vermeil',
      stoneId: 'ruby',
      size: '52',
    });
    store.addItem({
      piece: solenneRing,
      finishId: 'rose_vermeil',
      stoneId: 'ruby',
      size: '52',
      quantity: 2,
    });

    const items = useBagStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(3);
    // 3499 + 400 + 300 = 4199 per unit; * 3 = 12597
    expect(items[0].unitPriceInr).toBe(4199);
    expect(calculateBagSubtotalInr(items)).toBe(12597);

    const persistedRaw = window.localStorage.getItem(BAG_STORAGE_KEY);
    expect(persistedRaw).not.toBeNull();
    expect(persistedRaw).toContain('solenne-halo-ring::rose_vermeil::ruby::52');
  });

  it('normalizes whitespace around size so " 18\\" " merges into "18\\""', () => {
    expect(
      buildBagItemKey('celeste-halo', '925_silver', 'clear_diamond', ' 18" '),
    ).toBe('celeste-halo::925_silver::clear_diamond::18"');

    const store = useBagStore.getState();
    store.addItem({
      piece: celesteHalo,
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: '18"',
    });
    store.addItem({
      piece: celesteHalo,
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: ' 18" ',
    });

    const items = useBagStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].key).toBe('celeste-halo::925_silver::clear_diamond::18"');
    expect(items[0].size).toBe('18"');
    expect(items[0].quantity).toBe(2);
  });

  it('clamps decrement at >= 1 while removeItem deletes the line and clearBag empties', () => {
    const store = useBagStore.getState();
    store.addItem({
      piece: celesteHalo,
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: '18"',
      quantity: 2,
    });

    const key = buildBagItemKey('celeste-halo', '925_silver', 'clear_diamond', '18"');

    useBagStore.getState().decrementQuantity(key);
    expect(useBagStore.getState().items[0].quantity).toBe(1);

    // Must not drop below 1
    useBagStore.getState().decrementQuantity(key);
    expect(useBagStore.getState().items).toHaveLength(1);
    expect(useBagStore.getState().items[0].quantity).toBe(1);

    useBagStore.getState().updateQuantity(key, 0);
    expect(useBagStore.getState().items[0].quantity).toBe(1);

    useBagStore.getState().incrementQuantity(key);
    expect(useBagStore.getState().items[0].quantity).toBe(2);

    useBagStore.getState().removeItem(key);
    expect(useBagStore.getState().items).toHaveLength(0);

    useBagStore.getState().addItem({
      piece: eternalHeart,
      finishId: 'two_tone',
      stoneId: 'sapphire',
      size: '18"',
    });
    expect(useBagStore.getState().items).toHaveLength(1);
    useBagStore.getState().clearBag();
    expect(useBagStore.getState().items).toHaveLength(0);
  });

  it('falls back safely to [] when localStorage under sjewell-bag-v1 has corrupt JSON or unknown IDs', () => {
    window.localStorage.setItem(BAG_STORAGE_KEY, '{corrupt-json-payload');
    expect(() => useBagStore.getState().hydrate()).not.toThrow();
    expect(useBagStore.getState().items).toEqual([]);

    window.localStorage.setItem(
      BAG_STORAGE_KEY,
      JSON.stringify({
        items: [
          {
            productId: 'celeste-halo',
            finishId: 'unknown_finish',
            stoneId: 'clear_diamond',
            size: '18"',
            quantity: 1,
          },
          {
            productId: 'celeste-halo',
            finishId: '925_silver',
            stoneId: 'unknown_stone',
            size: '18"',
            quantity: 1,
          },
          {
            productId: 'non-existent-piece',
            finishId: '925_silver',
            stoneId: 'clear_diamond',
            size: '18"',
            quantity: 1,
          },
          {
            productId: 'eternal-heart',
            finishId: 'gold_vermeil',
            stoneId: 'emerald',
            size: '18"',
            quantity: 2,
          },
        ],
      }),
    );

    expect(() => useBagStore.getState().hydrate()).not.toThrow();
    const hydrated = useBagStore.getState().items;
    expect(hydrated).toHaveLength(1);
    expect(hydrated[0].productId).toBe('eternal-heart');
    expect(hydrated[0].quantity).toBe(2);
    expect(hydrated[0].unitPriceInr).toBe(3699);
  });

  it('starts empty before client hydrate() to match SSR and hydrates safely on corrupt or valid storage', async () => {
    window.localStorage.setItem(
      BAG_STORAGE_KEY,
      JSON.stringify({
        items: [
          {
            productId: 'celeste-halo',
            finishId: '925_silver',
            stoneId: 'clear_diamond',
            size: ' 18" ',
            quantity: 2,
          },
        ],
      }),
    );
    vi.resetModules();
    const freshValidModule = await import('../src/store/bag');
    expect(freshValidModule.useBagStore.getState().items).toEqual([]);
    expect(freshValidModule.useBagStore.getState().hydrated).toBe(false);

    freshValidModule.useBagStore.getState().hydrate();
    expect(freshValidModule.useBagStore.getState().hydrated).toBe(true);
    expect(freshValidModule.useBagStore.getState().items).toHaveLength(1);
    expect(freshValidModule.useBagStore.getState().items[0].size).toBe('18"');

    window.localStorage.setItem(BAG_STORAGE_KEY, 'not-json{{{');
    vi.resetModules();
    const freshCorruptModule = await import('../src/store/bag');
    expect(freshCorruptModule.useBagStore.getState().items).toEqual([]);
    expect(freshCorruptModule.useBagStore.getState().hydrated).toBe(false);
    expect(() => freshCorruptModule.useBagStore.getState().hydrate()).not.toThrow();
    expect(freshCorruptModule.useBagStore.getState().items).toEqual([]);
    expect(freshCorruptModule.useBagStore.getState().hydrated).toBe(true);
  });

  it('supports openBag, closeBag, toggleBag, getSubtotalInr, and getTotalCount helpers', () => {
    const store = useBagStore.getState();
    store.closeBag();
    expect(useBagStore.getState().isOpen).toBe(false);

    store.openBag();
    expect(useBagStore.getState().isOpen).toBe(true);

    store.toggleBag();
    expect(useBagStore.getState().isOpen).toBe(false);

    store.toggleBag();
    expect(useBagStore.getState().isOpen).toBe(true);

    store.closeBag();
    expect(useBagStore.getState().isOpen).toBe(false);

    expect(useBagStore.getState().getSubtotalInr()).toBe(0);
    expect(useBagStore.getState().getTotalCount()).toBe(0);

    store.addItem({
      piece: celesteHalo,
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: '16"',
      quantity: 2,
    });
    store.addItem({
      piece: eternalHeart,
      finishId: 'gold_vermeil',
      stoneId: 'emerald',
      size: '18"',
      quantity: 1,
    });

    // 2 * 2999 + 1 * 3699 = 9697
    expect(useBagStore.getState().getTotalCount()).toBe(3);
    expect(useBagStore.getState().getSubtotalInr()).toBe(9697);
  });
});

describe('whatsapp order builder', () => {
  const originalWhatsappEnv = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

  afterEach(() => {
    if (originalWhatsappEnv === undefined) {
      delete process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
    } else {
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = originalWhatsappEnv;
    }
  });

  it('generates Order Reference IDs matching SJ-YYYY-XXXX', () => {
    const ref = generateOrderReference(new Date(2026, 11, 13));
    expect(ref).toMatch(/^SJ-2026-[A-Z0-9]{4}$/);

    const defaultRef = generateOrderReference();
    const currentYear = String(new Date().getFullYear());
    expect(defaultRef).toMatch(new RegExp(`^SJ-${currentYear}-[A-Z0-9]{4}$`));
  });

  it('strips +, spaces, and - from phoneOverride or NEXT_PUBLIC_WHATSAPP_NUMBER when building wa.me URL', () => {
    const urlFromOverride = buildWhatsAppOrderUrl(
      'Order SJ-2026-1001',
      '+91 98765-43210',
    );
    expect(urlFromOverride).toBe(
      'https://wa.me/919876543210?text=Order%20SJ-2026-1001',
    );

    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = '+91 (912) 345-6789';
    const urlFromEnv = buildWhatsAppOrderUrl('Hello S JEWELL');
    expect(urlFromEnv).toBe(
      'https://wa.me/919123456789?text=Hello%20S%20JEWELL',
    );
  });

  it('falls back to BRAND_CONFIG.whatsappNumber when no phoneOverride or NEXT_PUBLIC_WHATSAPP_NUMBER is set', () => {
    delete process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
    const expectedDigits = BRAND_CONFIG.whatsappNumber.replace(/\D/g, '');
    const url = buildWhatsAppOrderUrl('Bespoke inquiry');
    expect(url).toBe(
      `https://wa.me/${expectedDigits}?text=Bespoke%20inquiry`,
    );
  });

  it('formats itemized WhatsApp order summary with lead-time note for made_to_order items and INR totals', () => {
    useBagStore.getState().clearBag();
    useBagStore.getState().addItem({
      piece: eternalHeart,
      finishId: 'gold_vermeil',
      stoneId: 'pink_tourmaline',
      size: '18"',
      quantity: 1,
    });
    useBagStore.getState().addItem({
      piece: celesteHalo,
      finishId: '925_silver',
      stoneId: 'clear_diamond',
      size: '16"',
      quantity: 2,
    });

    const items = useBagStore.getState().items;
    const summary = formatOrderSummaryText(
      items,
      {
        name: 'Aarav Mehta',
        phone: '+91 98200 11223',
        note: 'Gift wrap please',
      },
      'SJ-2026-4821',
    );

    expect(summary).toContain('S JEWELL');
    expect(summary).toContain('SJ-2026-4821');
    expect(summary).toContain('Aarav Mehta');
    expect(summary).toContain('+91 98200 11223');
    expect(summary).toContain('Gift wrap please');
    expect(summary).toContain('Eternal Heart');
    expect(summary).toContain('18k Gold Vermeil');
    expect(summary).toContain('Pink Tourmaline');
    expect(summary).toContain('Ships in 7–10 days');
    expect(summary).toContain('Celeste Halo');
    expect(summary).toContain('₹3,699');
    expect(summary).toContain('₹5,998');
    // Total = 3699 + 2 * 2999 = 9697
    expect(summary).toContain('₹9,697');
  });
});
