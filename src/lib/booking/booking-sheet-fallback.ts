import { isBookableDate } from "@/lib/booking/lead-time";
import { slotsForBucket } from "@/lib/booking/time-slots";
import type { DurationBucket } from "@/lib/sheets/packages";
import type { VisitorCalendarDay } from "@/lib/booking/time-occupancy";

const DEFAULT_SHARED = 12;
const DEFAULT_VIP = 3;

export function sheetFallbackEnabled(): boolean {
  if (process.env.BOOKING_SHEET_FALLBACK === "0") return false;
  if (process.env.BOOKING_SHEET_FALLBACK === "1") return true;
  return process.env.NODE_ENV === "development";
}

function capacity(transport: "shared" | "vip"): number {
  return transport === "vip" ? DEFAULT_VIP : DEFAULT_SHARED;
}

function parseYearMonth(month: string): { year: number; monthIndex: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(month.trim());
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const monthIndex = Number.parseInt(match[2], 10) - 1;
  if (!Number.isFinite(year) || monthIndex < 0 || monthIndex > 11) return null;
  return { year, monthIndex };
}

/** When Sheets is down, keep the booking UI usable in development. */
export function fallbackCalendarMonth(
  yearMonth: string,
  bucket: DurationBucket,
  transport: "shared" | "vip",
): VisitorCalendarDay[] {
  const parsed = parseYearMonth(yearMonth);
  if (!parsed) return [];
  const { year, monthIndex } = parsed;
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const cap = capacity(transport);
  const departures = slotsForBucket(bucket).map((slot) => ({ time: slot.time, remaining: cap, booked: false }));
  const days: VisitorCalendarDay[] = [];
  for (let day = 1; day <= lastDay; day++) {
    const iso = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const remaining = isBookableDate(iso) ? cap : 0;
    days.push({
      date: iso,
      configured: isBookableDate(iso),
      capacity: cap,
      used: 0,
      remaining,
      departures: departures.map((d) => ({
        ...d,
        remaining: isBookableDate(iso) ? cap : 0,
        booked: false,
      })),
    });
  }
  return days;
}

export function fallbackTimeSlots(
  date: string,
  bucket: DurationBucket,
  transport: "shared" | "vip",
  _need: number,
) {
  const cap = capacity(transport);
  if (!isBookableDate(date)) {
    return slotsForBucket(bucket).map((slot) => ({
      time: slot.time,
      remaining: 0,
      capacity: 0,
      available: false,
      booked: false,
    }));
  }
  return slotsForBucket(bucket).map((slot) => ({
    time: slot.time,
    remaining: cap,
    capacity: cap,
    available: true,
    booked: false,
  }));
}