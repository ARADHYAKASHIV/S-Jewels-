import { BRAND_CONFIG } from '../config/brand';
import { FINISH_BY_ID, STONE_BY_ID } from '../data/catalog';
import { formatInr } from './pricing';
import { BagItem, calculateBagSubtotalInr } from '../store/bag';

export interface CustomerOrderInput {
  name: string;
  phone: string;
  note?: string;
}

function randomFourDigits(): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const buffer = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buffer);
    return String(buffer[0] % 10000).padStart(4, '0');
  }
  return String(Math.floor(Math.random() * 10000)).padStart(4, '0');
}

export function generateOrderReference(date: Date = new Date()): string {
  const year = Number.isNaN(date.getTime())
    ? new Date().getFullYear()
    : date.getFullYear();
  return `SJ-${year}-${randomFourDigits()}`;
}

export function formatOrderSummaryText(
  items: readonly BagItem[],
  customer: CustomerOrderInput,
  orderRef: string,
): string {
  const customerName = customer.name.trim() || 'Guest';
  const customerPhone = customer.phone.trim() || 'Not provided';
  const customerNote = customer.note?.trim();
  const subtotalInr = calculateBagSubtotalInr(items);

  const lines: string[] = [
    `${BRAND_CONFIG.name} — Bespoke Order Inquiry`,
    `Order Reference: ${orderRef}`,
    '',
    `Customer: ${customerName}`,
    `Phone: ${customerPhone}`,
  ];

  if (customerNote) {
    lines.push(`Note: ${customerNote}`);
  }

  lines.push('', 'Items:');

  items.forEach((item, index) => {
    const finishLabel = FINISH_BY_ID[item.finishId]?.label ?? item.finishId;
    const stoneLabel = STONE_BY_ID[item.stoneId]?.label ?? item.stoneId;
    const lineTotal = item.unitPriceInr * item.quantity;

    lines.push(
      `${index + 1}. ${item.name} × ${item.quantity}`,
      `   Finish: ${finishLabel} | Stone: ${stoneLabel} | Size: ${item.size}`,
      `   Unit: ${formatInr(item.unitPriceInr)} | Line Total: ${formatInr(lineTotal)}`,
    );

    if (item.availability === 'made_to_order') {
      const leadTime = item.leadTimeLabel ?? 'Ships in 7–10 days';
      lines.push(`   Lead Time: Made to Order (${leadTime})`);
    }
  });

  lines.push(
    '',
    `Subtotal: ${formatInr(subtotalInr)}`,
    `Shipping: Free Insured Pan-India Shipping`,
    `Total: ${formatInr(subtotalInr)}`,
    '',
    BRAND_CONFIG.purityGuarantee,
  );

  return lines.join('\n');
}

export function buildWhatsAppOrderUrl(
  message: string,
  phoneOverride?: string,
): string {
  const envNumber =
    typeof process !== 'undefined' && process.env
      ? (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').trim()
      : '';
  const candidate =
    (phoneOverride ?? '').trim() || envNumber || BRAND_CONFIG.whatsappNumber;
  const digits =
    candidate.replace(/\D/g, '') ||
    BRAND_CONFIG.whatsappNumber.replace(/\D/g, '');

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
