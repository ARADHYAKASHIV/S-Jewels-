import { BRAND_CONFIG } from '../config/brand';
import {
  CatalogPiece,
  FINISH_BY_ID,
  FinishId,
  STONE_BY_ID,
  StoneId,
} from '../data/catalog';

export interface PiecePricingBreakdown {
  unitPriceInr: number;
  compareAtPriceInr?: number;
  finishSurchargeInr: number;
  stoneSurchargeInr: number;
}

const inrFormatter = new Intl.NumberFormat(BRAND_CONFIG.locale, {
  style: 'currency',
  currency: BRAND_CONFIG.currency,
  maximumFractionDigits: 0,
});

export function calculatePiecePricing(
  piece: CatalogPiece,
  finishId: FinishId,
  stoneId: StoneId,
): PiecePricingBreakdown {
  const finishSurchargeInr = FINISH_BY_ID[finishId].surchargeInr;
  const stoneSurchargeInr = STONE_BY_ID[stoneId].surchargeInr;
  const totalSurcharge = finishSurchargeInr + stoneSurchargeInr;

  const result: PiecePricingBreakdown = {
    unitPriceInr: piece.basePriceInr + totalSurcharge,
    finishSurchargeInr,
    stoneSurchargeInr,
  };

  if (piece.compareAtPriceInr !== undefined) {
    result.compareAtPriceInr = piece.compareAtPriceInr + totalSurcharge;
  }

  return result;
}

export function formatInr(amount: number): string {
  return inrFormatter.format(amount);
}
