'use client';

import { create } from 'zustand';
import {
  CATALOG_PIECES,
  CatalogPiece,
  FINISH_BY_ID,
  FinishId,
  JewelryCategory,
  PieceAvailability,
  STONE_BY_ID,
  StoneId,
} from '../data/catalog';
import { calculatePiecePricing } from '../lib/pricing';

export const BAG_STORAGE_KEY = 'sjewell-bag-v1';

const PIECE_BY_ID: Record<string, CatalogPiece> = Object.fromEntries(
  CATALOG_PIECES.map((piece) => [piece.id, piece]),
);

export interface BagItem {
  key: string;
  productId: string;
  name: string;
  category: JewelryCategory;
  finishId: FinishId;
  stoneId: StoneId;
  size: string;
  quantity: number;
  unitPriceInr: number;
  compareAtPriceInr?: number;
  availability: PieceAvailability;
  leadTimeLabel?: string;
}

export interface AddBagItemInput {
  piece: CatalogPiece;
  finishId: FinishId;
  stoneId: StoneId;
  size: string;
  quantity?: number;
}

export interface BagState {
  items: BagItem[];
  hydrated: boolean;
  isOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  toggleBag: () => void;
  addItem: (input: AddBagItemInput) => void;
  incrementQuantity: (key: string) => void;
  decrementQuantity: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearBag: () => void;
  hydrate: () => void;
  getSubtotalInr: () => number;
  getTotalCount: () => number;
}

export function buildBagItemKey(
  productId: string,
  finishId: FinishId,
  stoneId: StoneId,
  size: string,
): string {
  return `${productId}::${finishId}::${stoneId}::${size.trim()}`;
}

export function calculateBagSubtotalInr(items: readonly BagItem[]): number {
  return items.reduce(
    (sum, item) => sum + item.unitPriceInr * item.quantity,
    0,
  );
}

export function calculateBagItemCount(items: readonly BagItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

function isKnownFinishId(value: unknown): value is FinishId {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(FINISH_BY_ID, value)
  );
}

function isKnownStoneId(value: unknown): value is StoneId {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(STONE_BY_ID, value)
  );
}

function normalizeSize(rawSize: unknown, fallback?: string): string | null {
  if (typeof rawSize === 'string') {
    const trimmed = rawSize.trim();
    if (trimmed.length > 0) {
      return trimmed;
    }
  }
  if (typeof fallback === 'string') {
    const trimmedFallback = fallback.trim();
    if (trimmedFallback.length > 0) {
      return trimmedFallback;
    }
  }
  return null;
}

function createBagItemFromPiece(
  piece: CatalogPiece,
  finishId: FinishId,
  stoneId: StoneId,
  size: string,
  quantity: number,
): BagItem {
  const normalizedSize = size.trim();
  const pricing = calculatePiecePricing(piece, finishId, stoneId);
  return {
    key: buildBagItemKey(piece.id, finishId, stoneId, normalizedSize),
    productId: piece.id,
    name: piece.name,
    category: piece.category,
    finishId,
    stoneId,
    size: normalizedSize,
    quantity,
    unitPriceInr: pricing.unitPriceInr,
    ...(pricing.compareAtPriceInr !== undefined
      ? { compareAtPriceInr: pricing.compareAtPriceInr }
      : {}),
    availability: piece.availability,
    ...(piece.leadTimeLabel !== undefined
      ? { leadTimeLabel: piece.leadTimeLabel }
      : {}),
  };
}

function extractPersistedArray(parsed: unknown): unknown[] {
  if (Array.isArray(parsed)) {
    return parsed;
  }
  if (parsed && typeof parsed === 'object') {
    const record = parsed as Record<string, unknown>;
    if (Array.isArray(record.items)) {
      return record.items;
    }
    if (record.state && typeof record.state === 'object') {
      const stateRecord = record.state as Record<string, unknown>;
      if (Array.isArray(stateRecord.items)) {
        return stateRecord.items;
      }
    }
  }
  return [];
}

export function parsePersistedBagItems(raw: string | null): BagItem[] {
  if (!raw) {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  const candidates = extractPersistedArray(parsed);
  if (candidates.length === 0) {
    return [];
  }

  const byKey = new Map<string, BagItem>();

  for (const entry of candidates) {
    if (!entry || typeof entry !== 'object') {
      continue;
    }
    const candidate = entry as Record<string, unknown>;
    const productId = candidate.productId;
    if (
      typeof productId !== 'string' ||
      !Object.prototype.hasOwnProperty.call(PIECE_BY_ID, productId)
    ) {
      continue;
    }
    const piece = PIECE_BY_ID[productId];

    if (!isKnownFinishId(candidate.finishId)) {
      continue;
    }
    if (!isKnownStoneId(candidate.stoneId)) {
      continue;
    }
    const normalizedSize = normalizeSize(candidate.size);
    if (!normalizedSize) {
      continue;
    }
    if (
      typeof candidate.quantity !== 'number' ||
      !Number.isFinite(candidate.quantity) ||
      candidate.quantity < 1
    ) {
      continue;
    }

    const quantity = Math.floor(candidate.quantity);
    const item = createBagItemFromPiece(
      piece,
      candidate.finishId,
      candidate.stoneId,
      normalizedSize,
      quantity,
    );

    const existing = byKey.get(item.key);
    if (existing) {
      byKey.set(item.key, {
        ...existing,
        quantity: existing.quantity + item.quantity,
      });
    } else {
      byKey.set(item.key, item);
    }
  }

  return Array.from(byKey.values());
}

function readBagItemsFromStorage(): BagItem[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    return parsePersistedBagItems(window.localStorage.getItem(BAG_STORAGE_KEY));
  } catch {
    return [];
  }
}

function writeBagItemsToStorage(items: readonly BagItem[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(
      BAG_STORAGE_KEY,
      JSON.stringify({ version: 1, items }),
    );
  } catch {
    // Ignore storage write failures (e.g., private browsing or quota errors).
  }
}

function normalizePositiveInt(value: number | undefined, fallback = 1): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(1, Math.floor(value));
}

export const useBagStore = create<BagState>((set, get) => ({
  items: [],
  hydrated: false,
  isOpen: false,

  openBag: () => set({ isOpen: true }),
  closeBag: () => set({ isOpen: false }),
  toggleBag: () => set((state) => ({ isOpen: !state.isOpen })),

  addItem: ({ piece, finishId, stoneId, size, quantity }) => {
    const resolvedSize =
      normalizeSize(size, piece.sizes[0] ?? 'One Size') ?? 'One Size';
    const qtyToAdd = normalizePositiveInt(quantity, 1);
    const nextItem = createBagItemFromPiece(
      piece,
      finishId,
      stoneId,
      resolvedSize,
      qtyToAdd,
    );

    set((state) => {
      const existingIndex = state.items.findIndex(
        (item) => item.key === nextItem.key,
      );
      const nextItems =
        existingIndex >= 0
          ? state.items.map((item, idx) =>
              idx === existingIndex
                ? {
                    ...nextItem,
                    quantity: item.quantity + qtyToAdd,
                  }
                : item,
            )
          : [...state.items, nextItem];

      writeBagItemsToStorage(nextItems);
      return { items: nextItems };
    });
  },

  incrementQuantity: (key) => {
    set((state) => {
      const nextItems = state.items.map((item) =>
        item.key === key ? { ...item, quantity: item.quantity + 1 } : item,
      );
      writeBagItemsToStorage(nextItems);
      return { items: nextItems };
    });
  },

  decrementQuantity: (key) => {
    set((state) => {
      const nextItems = state.items.map((item) =>
        item.key === key
          ? { ...item, quantity: Math.max(1, item.quantity - 1) }
          : item,
      );
      writeBagItemsToStorage(nextItems);
      return { items: nextItems };
    });
  },

  updateQuantity: (key, quantity) => {
    if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
      return;
    }
    const clamped = Math.max(1, Math.floor(quantity));
    set((state) => {
      const nextItems = state.items.map((item) =>
        item.key === key ? { ...item, quantity: clamped } : item,
      );
      writeBagItemsToStorage(nextItems);
      return { items: nextItems };
    });
  },

  removeItem: (key) => {
    set((state) => {
      const nextItems = state.items.filter((item) => item.key !== key);
      writeBagItemsToStorage(nextItems);
      return { items: nextItems };
    });
  },

  clearBag: () => {
    writeBagItemsToStorage([]);
    set({ items: [] });
  },

  hydrate: () => {
    const items = readBagItemsFromStorage();
    set({ items, hydrated: true });
  },

  getSubtotalInr: () => calculateBagSubtotalInr(get().items),

  getTotalCount: () => calculateBagItemCount(get().items),
}));
