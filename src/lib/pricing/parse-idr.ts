/** Parse sheet/admin values: `1600000`, `1.600.000`, `Rp 1.600.000`. */
export function parseIdrAmount(raw: string | null | undefined): number {
  if (!raw?.trim()) return 0;
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return 0;
  const n = Number.parseInt(digits, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function formatIdrInput(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "";
  return String(Math.round(amount));
}