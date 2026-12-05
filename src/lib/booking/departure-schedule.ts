import "server-only";

import { sheetDateIso } from "@/lib/booking/sheet-date";
import { availabilityScheduleKey } from "@/lib/booking/departure-times";
import { getCachedSheetValues } from "@/lib/sheets/cached";

export type AvailabilityScheduleRow = {
  capacity: number | null;
  departureTimes: string;
};

export {
  availabilityScheduleKey,
  formatDepartureTimesInput,
  parseDepartureTimesInput,
  resolveDepartureSlots,
} from "@/lib/booking/departure-times";

export function buildAvailabilityScheduleIndex(rows: string[][]): Map<string, AvailabilityScheduleRow> {
  const index = new Map<string, AvailabilityScheduleRow>();
  if (rows.length < 2) return index;

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const dateIdx = headers.indexOf("date");
  const pkgIdx = headers.indexOf("package_slug");
  const transportIdx = headers.indexOf("transport");
  const capIdx = headers.indexOf("capacity");
  const timesIdx = headers.indexOf("departure_times");
  if (dateIdx < 0 || pkgIdx < 0) return index;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const date = sheetDateIso(row[dateIdx] ?? "");
    const packageSlug = String(row[pkgIdx] ?? "").trim();
    if (!date || !packageSlug) continue;
    const transport = (row[transportIdx] ?? "shared").toLowerCase() === "vip" ? "vip" : "shared";
    const capRaw = capIdx >= 0 ? row[capIdx] ?? "" : "";
    const cap = Number.parseInt(capRaw, 10);
    const departureTimes = timesIdx >= 0 ? (row[timesIdx] ?? "").trim() : "";
    index.set(availabilityScheduleKey(date, packageSlug, transport), {
      capacity: Number.isFinite(cap) ? cap : null,
      departureTimes,
    });
  }
  return index;
}

export async function loadAvailabilityScheduleIndex(): Promise<Map<string, AvailabilityScheduleRow>> {
  const rows = await getCachedSheetValues("availability");
  return buildAvailabilityScheduleIndex(rows);
}