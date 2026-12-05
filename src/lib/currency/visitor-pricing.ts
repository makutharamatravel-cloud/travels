import "server-only";

import { parsePriceDisplay } from "@/lib/booking/prices";
import { formatUsdPriceForVisitor } from "@/lib/currency/currency-fx";
import { getCurrencyConfig } from "@/lib/currency/currency-config";
import { getVisitorCurrency } from "@/lib/currency/get-currency";
import { getListingPriceForPackage } from "@/lib/pricing/get-tour-quote";
import { getPriceAdjustments } from "@/lib/pricing/adjustments";
import type { VisitorPackageQuotes } from "@/lib/currency/visitor-pricing-types";
import type { TourPackage } from "@/lib/sheets/packages";

export type { VisitorPackageQuotes };

export type VisitorPricing = {
  currency: string;
  formatPrice: (priceDisplay: string | null | undefined) => string;
  unitInVisitorCurrency: (priceDisplay: string | null | undefined) => number;
};

export async function getVisitorPricing(): Promise<VisitorPricing> {
  const [currency, config] = await Promise.all([getVisitorCurrency(), getCurrencyConfig()]);
  const fx = config.fxPerUsd;
  const rate = currency === "USD" ? 1 : fx[currency] ?? 1;
  return {
    currency,
    formatPrice: (priceDisplay) => formatUsdPriceForVisitor(priceDisplay, currency, fx),
    unitInVisitorCurrency: (priceDisplay) => {
      if (!priceDisplay?.trim()) return 0;
      return parsePriceDisplay(priceDisplay) * rate;
    },
  };
}

export async function getVisitorPackageQuotes(packages: TourPackage[]): Promise<VisitorPackageQuotes> {
  const pricing = await getVisitorPricing();
  const adjustments = await getPriceAdjustments();
  const priceBySlug: Record<string, string> = {};
  const unitBySlug: Record<string, number> = {};
  const compareBySlug: Record<string, string | null> = {};
  for (const pkg of packages) {
    const listing = await getListingPriceForPackage(
      pkg.slug,
      pkg.price,
      adjustments.childPricePercent,
    );
    priceBySlug[pkg.slug] = listing.displayPrice || pricing.formatPrice(pkg.price);
    unitBySlug[pkg.slug] = listing.unitFrom || pricing.unitInVisitorCurrency(pkg.price);
    compareBySlug[pkg.slug] = listing.compareAt;
  }
  return { currency: pricing.currency, priceBySlug, unitBySlug, compareBySlug };
}