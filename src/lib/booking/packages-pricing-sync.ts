import { parsePriceDisplay } from "@/lib/booking/prices";

export type PricingFields = {
  price_display: string;
  price_compare_at: string;
  discount_percent: string;
};

export type PricingTouch = "price_display" | "price_compare_at" | "discount_percent";

export function formatPriceAdmin(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "";
  const rounded = Math.round(amount * 100) / 100;
  return rounded % 1 === 0 ? `$${rounded.toFixed(0)}` : `$${rounded.toFixed(2)}`;
}

function parsePercent(raw: string): number | null {
  const n = Number.parseInt(raw.replace(/%/g, "").trim(), 10);
  return Number.isFinite(n) && n > 0 && n < 100 ? n : null;
}

/** Setelah admin mengubah satu field harga, isi field lain yang masih kosong / konsisten. */
export function syncPackagePricing(
  prev: PricingFields,
  touched: PricingTouch,
  nextValue: string,
): PricingFields {
  const next: PricingFields = { ...prev, [touched]: nextValue };

  const initial = parsePriceDisplay(next.price_compare_at);
  const actual = parsePriceDisplay(next.price_display);
  const discount = parsePercent(next.discount_percent);

  if (touched === "discount_percent") {
    if (discount != null && initial > 0) {
      next.price_display = formatPriceAdmin(initial * (1 - discount / 100));
    } else if (discount != null && actual > 0) {
      next.price_compare_at = formatPriceAdmin(actual / (1 - discount / 100));
    }
    return next;
  }

  if (touched === "price_compare_at") {
    if (initial > 0 && discount != null) {
      next.price_display = formatPriceAdmin(initial * (1 - discount / 100));
    } else if (initial > 0 && actual > 0 && actual < initial) {
      next.discount_percent = String(Math.round((1 - actual / initial) * 100));
    }
    return next;
  }

  if (touched === "price_display") {
    if (initial > 0 && actual > 0 && actual <= initial) {
      next.discount_percent = String(Math.round((1 - actual / initial) * 100));
    } else if (discount != null && actual > 0) {
      next.price_compare_at = formatPriceAdmin(actual / (1 - discount / 100));
    }
    return next;
  }

  return next;
}