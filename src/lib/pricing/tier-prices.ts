import type { AdultTierCode } from "@/lib/pricing/tier-codes";
import { ADULT_TIER_CODES, selectAdultTierCode } from "@/lib/pricing/tier-codes";

export type PackageTierTable = {
  adult: Partial<Record<AdultTierCode, number>>;
  childFlatIdr: number;
};

export type TourGuestQuoteIdr = {
  adultTier: AdultTierCode;
  adultUnitIdr: number;
  childUnitIdr: number;
  guestTotalIdr: number;
  soloAdultIdr: number;
  savingsPercent: number;
};

export function quoteTourGuestsIdr(
  table: PackageTierTable,
  adults: number,
  children: number,
): TourGuestQuoteIdr | null {
  const safeAdults = Math.max(0, Math.floor(adults));
  const safeChildren = Math.max(0, Math.floor(children));
  if (safeAdults < 1 && safeChildren > 0) return null;
  if (safeAdults < 1 && safeChildren < 1) return null;

  const adultTier = selectAdultTierCode(safeAdults, safeChildren);
  const soloAdultIdr = table.adult.solo ?? 0;
  const adultUnitIdr = table.adult[adultTier] ?? soloAdultIdr;
  if (adultUnitIdr <= 0 && safeAdults > 0) return null;

  const childUnitIdr =
    safeChildren > 0 ? table.childFlatIdr || 0 : 0;
  if (safeChildren > 0 && childUnitIdr <= 0) return null;

  const guestTotalIdr = adultUnitIdr * safeAdults + childUnitIdr * safeChildren;
  let savingsPercent = 0;
  if (soloAdultIdr > 0 && adultUnitIdr < soloAdultIdr) {
    savingsPercent = Math.round((1 - adultUnitIdr / soloAdultIdr) * 100);
  }

  return {
    adultTier,
    adultUnitIdr,
    childUnitIdr,
    guestTotalIdr,
    soloAdultIdr,
    savingsPercent,
  };
}

/** Lowest adult per-guest IDR (best group rate) for “from” pricing on cards. */
export function bestAdultUnitIdr(table: PackageTierTable): number {
  const values = ADULT_TIER_CODES.map((code) => table.adult[code]).filter(
    (n): n is number => typeof n === "number" && n > 0,
  );
  if (values.length === 0) return 0;
  return Math.min(...values);
}

export function hasTierPricing(table: PackageTierTable | undefined): boolean {
  if (!table) return false;
  if (table.childFlatIdr > 0) return true;
  return ADULT_TIER_CODES.some((code) => (table.adult[code] ?? 0) > 0);
}