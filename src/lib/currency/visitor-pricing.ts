import "server-only";

import { parsePriceDisplay } from "@/lib/booking/prices";
import { formatUsdPriceForVisitor } from "@/lib/currency/currency-fx";
import { getCurrencyConfig } from "@/lib/currency/currency-config";
import { getVisitorCurrency } from "@/lib/currency/get-currency";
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
  const priceBySlug: Record<string, string> = {};
  const unitBySlug: Record<string, number> = {};
  for (const pkg of packages) {
    priceBySlug[pkg.slug] = pricing.formatPrice(pkg.price);
    unitBySlug[pkg.slug] = pricing.unitInVisitorCurrency(pkg.price);
  }
  return { currency: pricing.currency, priceBySlug, unitBySlug };
}