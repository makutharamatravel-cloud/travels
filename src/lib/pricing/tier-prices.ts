import type { AdultTierCode } from "@/lib/pricing/tier-codes";
import {
  ADULT_TIER_CODES,
  ADULT_TIER_LABELS,
  BUILTIN_ADULT_RANGES,
} from "@/lib/pricing/tier-codes";

export type ExtraAdultTier = {
  code: string;
  label: string;
  minAdults: number;
  maxAdults: number | null;
  priceIdr: number;
};

export type PackageTierTable = {
  adult: Partial<Record<AdultTierCode, number>>;
  childFlatIdr: number;
  extras: ExtraAdultTier[];
};

export type TourGuestQuoteIdr = {
  adultTier: string;
  tierLabel: string;
  adultUnitIdr: number;
  childUnitIdr: number;
  guestTotalIdr: number;
  soloAdultIdr: number;
  savingsPercent: number;
};

type PricedBand = {
  code: string;
  label: string;
  min: number;
  max: number | null;
  price: number;
  when?: "with_child" | "no_child";
  builtin: boolean;
};

function span(band: PricedBand): number {
  if (band.max == null) return 10_000;
  return band.max - band.min;
}

function bandsFromTable(table: PackageTierTable): PricedBand[] {
  const bands: PricedBand[] = [];
  for (const code of ADULT_TIER_CODES) {
    const price = table.adult[code];
    if (!price || price <= 0) continue;
    const range = BUILTIN_ADULT_RANGES[code];
    bands.push({
      code,
      label: ADULT_TIER_LABELS[code],
      min: range.min,
      max: range.max,
      price,
      when: range.when,
      builtin: true,
    });
  }
  for (const extra of table.extras ?? []) {
    if (extra.priceIdr <= 0 || extra.minAdults < 1) continue;
    bands.push({
      code: extra.code,
      label: extra.label || extra.code,
      min: extra.minAdults,
      max: extra.maxAdults,
      price: extra.priceIdr,
      builtin: false,
    });
  }
  return bands;
}

/** 1 adult + 1 child has its own price and is not a 2-pax group. */
function isSoloWithOneChild(adults: number, children: number): boolean {
  return adults === 1 && children === 1;
}

function bandMatches(band: PricedBand, adults: number, children: number): boolean {
  if (band.when === "with_child") return isSoloWithOneChild(adults, children);
  if (band.when === "no_child") return adults === 1 && children === 0;
  if (isSoloWithOneChild(adults, children) || adults < 1) return false;
  const pax = adults + children;
  if (pax < band.min) return false;
  if (band.max != null && pax > band.max) return false;
  return true;
}

/** Narrowest matching band. Built-in wins a tie so existing tours stay on their current tier. */
export function pickAdultBand(
  table: PackageTierTable,
  adults: number,
  children: number,
): { code: string; label: string; price: number } | null {
  const matches = bandsFromTable(table).filter((band) => bandMatches(band, adults, children));
  matches.sort((a, b) => {
    if (b.min !== a.min) return b.min - a.min;
    if (span(a) !== span(b)) return span(a) - span(b);
    if (a.builtin !== b.builtin) return a.builtin ? -1 : 1;
    return a.code.localeCompare(b.code);
  });
  const picked = matches[0];
  if (picked) return { code: picked.code, label: picked.label, price: picked.price };
  const solo = table.adult.solo ?? 0;
  if (adults >= 1 && solo > 0) {
    return { code: "solo", label: ADULT_TIER_LABELS.solo, price: solo };
  }
  return null;
}

/** Discount of `price` against the 1 pax price. 0 when the price is not lower. */
export function discountVersusBase(base: number, price: number): number | null {
  if (base <= 0 || price <= 0) return null;
  if (price >= base) return 0;
  return (1 - price / base) * 100;
}

export function formatDiscountPercent(percent: number): string {
  return `${percent.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

export function quoteTourGuestsIdr(
  table: PackageTierTable,
  adults: number,
  children: number,
): TourGuestQuoteIdr | null {
  const safeAdults = Math.max(0, Math.floor(adults));
  const safeChildren = Math.max(0, Math.floor(children));
  if (safeAdults < 1 && safeChildren > 0) return null;
  if (safeAdults < 1 && safeChildren < 1) return null;

  const picked = pickAdultBand(table, safeAdults, safeChildren);
  const soloAdultIdr = table.adult.solo ?? 0;
  const adultUnitIdr = picked?.price ?? 0;
  const adultTier = picked?.code ?? "solo";
  const tierLabel = picked?.label ?? ADULT_TIER_LABELS.solo;
  if (adultUnitIdr <= 0 && safeAdults > 0) return null;

  const childUnitIdr =
    safeChildren > 0 ? table.childFlatIdr || 0 : 0;
  if (safeChildren > 0 && childUnitIdr <= 0) return null;

  const guestTotalIdr = adultUnitIdr * safeAdults + childUnitIdr * safeChildren;
  let savingsPercent = 0;
  if (soloAdultIdr > 0 && adultUnitIdr < soloAdultIdr) {
    const discount = discountVersusBase(soloAdultIdr, adultUnitIdr);
    savingsPercent = discount == null ? 0 : Math.round(discount * 100) / 100;
  }

  return {
    adultTier,
    tierLabel,
    adultUnitIdr,
    childUnitIdr,
    guestTotalIdr,
    soloAdultIdr,
    savingsPercent,
  };
}

/** Lowest adult per-guest IDR. Used when the package has no card-price choice yet. */
export function bestAdultUnitIdr(table: PackageTierTable): number {
  const values = [
    ...ADULT_TIER_CODES.map((code) => table.adult[code]),
    ...(table.extras ?? []).map((extra) => extra.priceIdr),
  ].filter((n): n is number => typeof n === "number" && n > 0);
  if (values.length === 0) return 0;
  return Math.min(...values);
}

export function hasTierPricing(table: PackageTierTable | undefined): boolean {
  if (!table) return false;
  if (table.childFlatIdr > 0) return true;
  if ((table.extras ?? []).some((extra) => extra.priceIdr > 0)) return true;
  return ADULT_TIER_CODES.some((code) => (table.adult[code] ?? 0) > 0);
}

export function listedCardTierPrice(table: PackageTierTable, code: string): number {
  if (!code) return 0;
  if (code === "child") return table.childFlatIdr ?? 0;
  if ((ADULT_TIER_CODES as readonly string[]).includes(code)) {
    return table.adult[code as AdultTierCode] ?? 0;
  }
  return (table.extras ?? []).find((row) => row.code === code)?.priceIdr ?? 0;
}

/** Tier shown on public cards when the admin has not saved a choice. */
export function defaultCardTierCode(table: PackageTierTable): string {
  const best = bestAdultUnitIdr(table);
  if (best > 0) {
    for (const code of ADULT_TIER_CODES) {
      if ((table.adult[code] ?? 0) === best) return code;
    }
    const extra = (table.extras ?? []).find((row) => row.priceIdr === best);
    if (extra) return extra.code;
  }
  if ((table.childFlatIdr ?? 0) > 0) return "child";
  return "solo";
}

/** Price, strikethrough (1 pax), and discount for the tier chosen on the tour card. */
export function cardDisplayFromTier(
  table: PackageTierTable,
  selectedCode: string | undefined,
): { priceIdr: number; compareIdr: number | null; discountPercent: number | null } | null {
  const requested = (selectedCode ?? "").trim();
  const code =
    requested && listedCardTierPrice(table, requested) > 0 ? requested : defaultCardTierCode(table);
  const price = listedCardTierPrice(table, code);
  if (price <= 0) return null;
  const solo = table.adult.solo ?? 0;
  if (code === "child" || solo <= 0 || price >= solo) {
    return { priceIdr: price, compareIdr: null, discountPercent: null };
  }
  const discount = discountVersusBase(solo, price);
  return {
    priceIdr: price,
    compareIdr: solo,
    discountPercent: discount != null && discount > 0 ? Math.round(discount * 100) / 100 : null,
  };
}