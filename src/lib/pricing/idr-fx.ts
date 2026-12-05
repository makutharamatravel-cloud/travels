/** Convert IDR amounts to USD using settings `idr_per_usd` or FX table fallback. */
export function idrToUsd(amountIdr: number, idrPerUsd: number): number {
  if (amountIdr <= 0) return 0;
  const rate = idrPerUsd > 0 ? idrPerUsd : 16_000;
  return amountIdr / rate;
}

export function usdToVisitorAmount(
  amountUsd: number,
  visitorCurrency: string,
  fxPerUsd: Record<string, number>,
): number {
  if (amountUsd <= 0) return 0;
  const code = visitorCurrency.toUpperCase();
  if (code === "USD") return amountUsd;
  const rate = fxPerUsd[code] ?? 1;
  return amountUsd * rate;
}

export function visitorToUsd(
  amountVisitor: number,
  visitorCurrency: string,
  fxPerUsd: Record<string, number>,
): number {
  if (amountVisitor <= 0) return 0;
  const code = visitorCurrency.toUpperCase();
  if (code === "USD") return amountVisitor;
  const rate = fxPerUsd[code] ?? 1;
  return rate > 0 ? amountVisitor / rate : amountVisitor;
}