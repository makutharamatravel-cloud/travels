/** Accepts `29.6` or locale `29,6` from number/text inputs. */
export function parseDecimalInput(raw: string): number {
  const normalized = raw.trim().replace(",", ".");
  const n = Number.parseFloat(normalized);
  return Number.isFinite(n) ? n : 0;
}