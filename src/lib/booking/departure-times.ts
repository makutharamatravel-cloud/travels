import { normalizeStartTime, slotsForBucket, type DepartureSlot } from "@/lib/booking/time-slots";
import type { DurationBucket } from "@/lib/sheets/packages";

export function availabilityScheduleKey(
  date: string,
  packageSlug: string,
  transport: "vip" | "shared",
): string {
  return `${date}|${packageSlug}|${transport}`;
}

/** Comma-separated pickup times, e.g. `08:00, 13:00`. Safe for client components. */
export function parseDepartureTimesInput(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[,|;]+/)) {
    const time = normalizeStartTime(part.trim());
    if (!time || seen.has(time)) continue;
    seen.add(time);
    out.push(time);
  }
  return out.sort();
}

export function formatDepartureTimesInput(raw: string): string {
  return parseDepartureTimesInput(raw).join(",");
}

export function resolveDepartureSlots(
  bucket: DurationBucket,
  departureTimesRaw: string | undefined,
): DepartureSlot[] {
  const defaults = slotsForBucket(bucket);
  const byTime = new Map(defaults.map((slot) => [slot.time, slot]));
  const custom = parseDepartureTimesInput(departureTimesRaw ?? "");
  if (custom.length === 0) return defaults;

  const fallbackHours = defaults[0]?.hours ?? 5;
  return custom.map((time) => byTime.get(time) ?? { time, hours: fallbackHours });
}