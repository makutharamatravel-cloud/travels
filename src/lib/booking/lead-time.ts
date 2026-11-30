/** Guest bookings close the day before. Today in Jakarta is never selectable. */

export function jakartaTodayIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
}

export function addIsoDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const next = new Date(Date.UTC(year, (month ?? 1) - 1, (day ?? 1) + days));
  return next.toISOString().slice(0, 10);
}

/** First date a guest may book: tomorrow in Asia/Jakarta. */
export function earliestBookableIso(now = new Date()): string {
  return addIsoDays(jakartaTodayIso(now), 1);
}

export function isBookableDate(iso: string, now = new Date()): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) && iso >= earliestBookableIso(now);
}
