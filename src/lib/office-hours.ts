/** Makutharama Travel desk hours, Asia/Jakarta (WIB). Minutes from midnight. */
export const OFFICE_HOURS = [
  { id: "mon", open: 8 * 60, close: 17 * 60 },
  { id: "tue", open: 8 * 60, close: 17 * 60 },
  { id: "wed", open: 8 * 60, close: 17 * 60 },
  { id: "thu", open: 8 * 60, close: 17 * 60 },
  { id: "fri", open: 8 * 60, close: 17 * 60 },
  { id: "sat", open: 9 * 60, close: 17 * 60 },
  { id: "sun", open: 9 * 60, close: 17 * 60 },
] as const;

export type OfficeDayId = (typeof OFFICE_HOURS)[number]["id"];

const WEEKDAY_TO_ID: Record<string, OfficeDayId> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
};

export function getJakartaClock(date = new Date()): { dayId: OfficeDayId; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const weekday = parts.find((part) => part.type === "weekday")?.value ?? "Mon";
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  const dayId = WEEKDAY_TO_ID[weekday.slice(0, 3)] ?? "mon";
  const safeHour = Number.isFinite(hour) ? hour % 24 : 0;
  const safeMinute = Number.isFinite(minute) ? minute : 0;

  return { dayId, minutes: safeHour * 60 + safeMinute };
}

export function isOfficeOpen(dayId: OfficeDayId, minutes: number): boolean {
  const row = OFFICE_HOURS.find((day) => day.id === dayId);
  if (!row) return false;
  return minutes >= row.open && minutes < row.close;
}

function formatId(mins: number): string {
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  return `${String(hours).padStart(2, "0")}.${String(minutes).padStart(2, "0")}`;
}

function formatEn(mins: number): string {
  const hours24 = Math.floor(mins / 60);
  const minutes = mins % 60;
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function formatOfficeRange(open: number, close: number, locale: "en" | "id"): string {
  if (locale === "id") return `${formatId(open)}–${formatId(close)}`;
  return `${formatEn(open)} – ${formatEn(close)}`;
}
