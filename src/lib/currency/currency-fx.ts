import { getCurrencyDefinition } from "@/lib/currency/currencies";
import { parsePriceDisplay } from "@/lib/booking/prices";

/** Approximate units of foreign currency per 1 USD (display-only fallback). */
export const DEFAULT_FX_PER_USD: Record<string, number> = {
  USD: 1,
  IDR: 16_000,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 150,
  CNY: 7.2,
  AUD: 1.52,
  CAD: 1.36,
  CHF: 0.88,
  HKD: 7.8,
  SGD: 1.34,
  SEK: 10.5,
  NOK: 10.8,
  DKK: 6.9,
  NZD: 1.65,
  KRW: 1350,
  INR: 83,
  MYR: 4.7,
  THB: 35,
  PHP: 56,
  VND: 24_500,
  TWD: 32,
  AED: 3.67,
  SAR: 3.75,
  QAR: 3.64,
  KWD: 0.31,
  BHD: 0.38,
  OMR: 0.38,
  JOD: 0.71,
  ILS: 3.7,
  TRY: 32,
  RUB: 92,
  PLN: 4.0,
  CZK: 23,
  HUF: 360,
  RON: 4.6,
  BGN: 1.8,
  UAH: 41,
  MXN: 17,
  BRL: 5.0,
  ARS: 900,
  CLP: 950,
  COP: 4000,
  PEN: 3.7,
  ZAR: 18,
  EGP: 48,
  NGN: 1500,
  KES: 130,
  MAD: 10,
  PKR: 278,
  BDT: 110,
  LKR: 300,
  NPR: 133,
  MMK: 2100,
  KHR: 4100,
  LAK: 21_000,
  BND: 1.34,
  FJD: 2.25,
  XPF: 110,
  ISK: 138,
  HRK: 6.9,
  RSD: 108,
  GEL: 2.7,
  AMD: 410,
  AZN: 1.7,
  KZT: 450,
  UZS: 12_500,
  MNT: 3400,
  KGS: 89,
  TJS: 10.9,
  TMT: 3.5,
  AOA: 830,
  XOF: 600,
  XAF: 600,
  GHS: 15,
  TZS: 2600,
  UGX: 3800,
  RWF: 1300,
  ETB: 57,
  DZD: 134,
  TND: 3.1,
  LYD: 4.8,
  BWP: 13.6,
  MUR: 45,
  SCR: 14,
};

const ZERO_DECIMAL = new Set([
  "IDR",
  "JPY",
  "KRW",
  "VND",
  "CLP",
  "PYG",
  "UGX",
  "RWF",
  "XOF",
  "XAF",
  "XPF",
  "HUF",
  "ISK",
]);

export function parseFxRatesFromSettings(raw: string | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw?.trim()) return out;
  for (const part of raw.split("|")) {
    const [code, rateStr] = part.split(":").map((s) => s.trim());
    if (!code || !rateStr) continue;
    const rate = Number.parseFloat(rateStr);
    if (Number.isFinite(rate) && rate > 0) out[code.toUpperCase()] = rate;
  }
  return out;
}

export function buildFxPerUsd(map: Map<string, string>): Readonly<Record<string, number>> {
  const merged: Record<string, number> = { ...DEFAULT_FX_PER_USD };
  const fromSettings = parseFxRatesFromSettings(map.get("currency_fx_rates"));
  for (const [code, rate] of Object.entries(fromSettings)) merged[code] = rate;

  const idr = map.get("usd_to_idr_rate");
  if (idr) {
    const n = Number.parseFloat(idr);
    if (Number.isFinite(n) && n > 0) merged.IDR = n;
  }
  merged.USD = 1;
  return merged;
}

export function formatMoneyLocalized(amount: number, currencyCode: string): string {
  const code = currencyCode.toUpperCase();
  const def = getCurrencyDefinition(code);
  const symbol = def?.symbol ?? code;

  if (ZERO_DECIMAL.has(code)) {
    const n = Math.round(amount);
    return `${symbol}${n.toLocaleString("en-US")}`;
  }

  const rounded = amount >= 100 ? amount.toFixed(0) : amount.toFixed(2);
  return `${symbol}${Number(rounded).toLocaleString("en-US", {
    minimumFractionDigits: rounded.includes(".") ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

/** Sheet prices are stored as USD display strings (e.g. $285). */
export function formatUsdPriceForVisitor(
  priceDisplay: string | null | undefined,
  currencyCode: string,
  fxPerUsd: Readonly<Record<string, number>>,
): string {
  if (!priceDisplay?.trim()) return "";
  const usd = parsePriceDisplay(priceDisplay);
  if (usd <= 0) return priceDisplay;

  const code = currencyCode.toUpperCase();
  if (code === "USD") return formatMoneyLocalized(usd, "USD");

  const rate = fxPerUsd[code];
  if (!rate) return priceDisplay;

  return formatMoneyLocalized(usd * rate, code);
}