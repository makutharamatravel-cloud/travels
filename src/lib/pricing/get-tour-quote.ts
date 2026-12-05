import "server-only";

import { getCurrencyConfig } from "@/lib/currency/currency-config";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import { getVisitorCurrency } from "@/lib/currency/get-currency";
import { parsePriceDisplay } from "@/lib/booking/prices";
import { idrToUsd, usdToVisitorAmount, visitorToUsd } from "@/lib/pricing/idr-fx";
import {
  bestAdultUnitIdr,
  hasTierPricing,
  quoteTourGuestsIdr,
  type PackageTierTable,
} from "@/lib/pricing/tier-prices";
import { ADULT_TIER_LABELS } from "@/lib/pricing/tier-codes";
import { getNumberSetting } from "@/lib/sheets/settings";
import { getPackageTierMap, getPackageTierTable } from "@/lib/sheets/package-price-tiers";
import { childUnit, DEFAULT_CHILD_PRICE_PERCENT } from "@/lib/pricing/adjustments";

export type TourQuote = {
  currency: string;
  adultUnit: number;
  childUnit: number;
  guestTotal: number;
  guestTotalUsd: number;
  soloAdultUnit: number | null;
  savingsPercent: number;
  adultTier: string | null;
  tierLabel: string | null;
  usesTiers: boolean;
};

async function idrPerUsd(): Promise<number> {
  const fromSetting = await getNumberSetting("idr_per_usd", 0);
  if (fromSetting > 0) return fromSetting;
  const config = await getCurrencyConfig();
  return config.fxPerUsd.IDR ?? 16_000;
}

async function convertIdrToVisitor(amountIdr: number, currency: string, fx: Record<string, number>, idrRate: number) {
  const usd = idrToUsd(amountIdr, idrRate);
  return usdToVisitorAmount(usd, currency, fx);
}

export async function getTourQuote(input: {
  packageSlug: string;
  adults: number;
  children: number;
  /** Flat USD display fallback from packages.price_display */
  legacyPriceDisplay?: string;
  childPricePercent?: number;
  tierTable?: PackageTierTable | null;
}): Promise<TourQuote> {
  const [currency, config, idrRate] = await Promise.all([
    getVisitorCurrency(),
    getCurrencyConfig(),
    idrPerUsd(),
  ]);
  const fx = config.fxPerUsd;
  const childPct = input.childPricePercent ?? DEFAULT_CHILD_PRICE_PERCENT;

  let table = input.tierTable;
  if (table === undefined) {
    table = await getPackageTierTable(input.packageSlug);
  }

  if (table && hasTierPricing(table)) {
    const idrQuote = quoteTourGuestsIdr(table, input.adults, input.children);
    if (!idrQuote) {
      throw new Error("Children must travel with at least one adult.");
    }
    const adultUnit = await convertIdrToVisitor(idrQuote.adultUnitIdr, currency, fx, idrRate);
    const childUnitAmount =
      input.children > 0
        ? await convertIdrToVisitor(idrQuote.childUnitIdr, currency, fx, idrRate)
        : 0;
    const guestTotal = await convertIdrToVisitor(idrQuote.guestTotalIdr, currency, fx, idrRate);
    const guestTotalUsd = idrToUsd(idrQuote.guestTotalIdr, idrRate);
    const soloAdultUnit =
      idrQuote.soloAdultIdr > 0
        ? await convertIdrToVisitor(idrQuote.soloAdultIdr, currency, fx, idrRate)
        : null;

    return {
      currency,
      adultUnit,
      childUnit: childUnitAmount,
      guestTotal,
      guestTotalUsd,
      soloAdultUnit,
      savingsPercent: idrQuote.savingsPercent,
      adultTier: idrQuote.adultTier,
      tierLabel: ADULT_TIER_LABELS[idrQuote.adultTier],
      usesTiers: true,
    };
  }

  const legacyUsd = parsePriceDisplay(input.legacyPriceDisplay ?? "");
  const rate = currency === "USD" ? 1 : fx[currency] ?? 1;
  const adultUnit = legacyUsd * rate;
  const childUnitAmount = childUnit(legacyUsd, childPct) * rate;
  const guestTotal =
    adultUnit * Math.max(1, input.adults) + childUnitAmount * Math.max(0, input.children);

  return {
    currency,
    adultUnit,
    childUnit: childUnitAmount,
    guestTotal,
    guestTotalUsd: legacyUsd * Math.max(1, input.adults) + childUnit(legacyUsd, childPct) * Math.max(0, input.children),
    soloAdultUnit: adultUnit > 0 ? adultUnit : null,
    savingsPercent: 0,
    adultTier: null,
    tierLabel: null,
    usesTiers: false,
  };
}

export async function getListingPriceForPackage(
  slug: string,
  legacyPriceDisplay: string,
  childPricePercent: number,
): Promise<{ displayPrice: string; compareAt: string | null; unitFrom: number; currency: string }> {
  const [currency, config, idrRate, tierMap] = await Promise.all([
    getVisitorCurrency(),
    getCurrencyConfig(),
    idrPerUsd(),
    getPackageTierMap(),
  ]);
  const fx = config.fxPerUsd;
  const table = tierMap.get(slug);

  if (table && hasTierPricing(table)) {
    const fromIdr = bestAdultUnitIdr(table);
    const soloIdr = table.adult.solo ?? fromIdr;
    const fromVisitor = usdToVisitorAmount(idrToUsd(fromIdr, idrRate), currency, fx);
    const soloVisitor = usdToVisitorAmount(idrToUsd(soloIdr, idrRate), currency, fx);
    return {
      currency,
      unitFrom: fromVisitor,
      displayPrice: formatMoneyLocalized(fromVisitor, currency),
      compareAt: soloVisitor > fromVisitor ? formatMoneyLocalized(soloVisitor, currency) : null,
    };
  }

  const rate = currency === "USD" ? 1 : fx[currency] ?? 1;
  const unit = parsePriceDisplay(legacyPriceDisplay) * rate;
  return {
    currency,
    unitFrom: unit,
    displayPrice: unit > 0 ? formatMoneyLocalized(unit, currency) : legacyPriceDisplay,
    compareAt: null,
  };
}

export function roundVisitorMoney(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  if (amount >= 100) return Math.round(amount);
  return Math.round(amount * 100) / 100;
}

export async function vipFeeInVisitorCurrency(vipUsd: number): Promise<number> {
  const [currency, config] = await Promise.all([getVisitorCurrency(), getCurrencyConfig()]);
  return roundVisitorMoney(usdToVisitorAmount(vipUsd, currency, config.fxPerUsd));
}

export { visitorToUsd };