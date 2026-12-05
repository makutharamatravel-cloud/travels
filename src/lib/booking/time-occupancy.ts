import {
  availabilityScheduleKey,
  loadAvailabilityScheduleIndex,
  resolveDepartureSlots,
} from "@/lib/booking/departure-schedule";
import { isBookableDate } from "@/lib/booking/lead-time";
import { getOccupancy, getOccupancyForMonth, type OccupancyResult } from "@/lib/booking/occupancy";
import { sheetDateIso } from "@/lib/booking/sheet-date";
import {
  isStartTime,
  minutesOf,
  rangesOverlap,
  readStartWindow,
  type DepartureSlot,
} from "@/lib/booking/time-slots";
import { getCachedSheetValues } from "@/lib/sheets/cached";
import type { DurationBucket } from "@/lib/sheets/packages";

const ACTIVE = new Set(["pending_payment", "proof_submitted", "paid", "confirmed", "assigned", "completed"]);

export type TimeSlotStatus = {
  time: string;
  remaining: number;
  capacity: number;
  available: boolean;
};

type Busy = {
  orderId: string;
  packageSlug: string;
  transport: "shared" | "vip";
  start: number;
  end: number;
  guests: number;
};

function headerIndex(headers: string[], name: string): number {
  return headers.findIndex((h) => h.trim().toLowerCase() === name);
}

async function loadBusyByDate(): Promise<Map<string, Busy[]>> {
  let orders: string[][] = [];
  let lines: string[][] = [];
  try {
    [orders, lines] = await Promise.all([
      getCachedSheetValues("orders"),
      getCachedSheetValues("order_lines"),
    ]);
  } catch {
    return new Map();
  }
  const byDate = new Map<string, Busy[]>();
  if (orders.length < 2 || lines.length < 2) return byDate;

  const orderHeaders = orders[0];
  const idIdx = headerIndex(orderHeaders, "id") >= 0 ? headerIndex(orderHeaders, "id") : headerIndex(orderHeaders, "order_id");
  const statusIdx = headerIndex(orderHeaders, "status");
  const transportIdx = headerIndex(orderHeaders, "transport");
  const notesIdx = headerIndex(orderHeaders, "notes");

  const meta = new Map<string, { transport: "shared" | "vip"; window: { time: string; hours: number } | null }>();
  for (let i = 1; i < orders.length; i++) {
    const row = orders[i];
    const id = row[idIdx];
    if (!id || !ACTIVE.has((row[statusIdx] ?? "").toLowerCase())) continue;
    const transport = (row[transportIdx] ?? "").toLowerCase() === "vip" ? "vip" : "shared";
    meta.set(id, { transport, window: readStartWindow(row[notesIdx] ?? "") });
  }

  const lineHeaders = lines[0];
  const lineOrderIdx = headerIndex(lineHeaders, "order_id");
  const linePkgIdx = headerIndex(lineHeaders, "package_slug");
  const lineDateIdx = headerIndex(lineHeaders, "tour_date");
  const lineQtyIdx = headerIndex(lineHeaders, "qty");

  const vipSeenByDate = new Map<string, Set<string>>();
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    const orderId = row[lineOrderIdx] ?? "";
    const info = meta.get(orderId);
    if (!info) continue;
    const slug = row[linePkgIdx] ?? "";
    if (!slug || slug.startsWith("car:") || slug === "adjust:vip") continue;
    const date = sheetDateIso(row[lineDateIdx]);
    if (!date) continue;
    const guests = Number.parseInt(row[lineQtyIdx] ?? "1", 10) || 1;
    if (!info.window) continue;
    const start = minutesOf(info.window.time);
    const end = start + info.window.hours * 60;
    const list = byDate.get(date) ?? [];
    if (info.transport === "vip") {
      let seen = vipSeenByDate.get(date);
      if (!seen) {
        seen = new Set();
        vipSeenByDate.set(date, seen);
      }
      if (seen.has(orderId)) continue;
      seen.add(orderId);
      list.push({ orderId, packageSlug: slug, transport: "vip", start, end, guests: 1 });
    } else {
      list.push({ orderId, packageSlug: slug, transport: "shared", start, end, guests });
    }
    byDate.set(date, list);
  }
  return byDate;
}

async function busyOnDate(date: string): Promise<Busy[]> {
  const map = await loadBusyByDate();
  return map.get(date) ?? [];
}

export type CalendarDepartureRemaining = { time: string; remaining: number };

export type VisitorCalendarDay = {
  date: string;
  /** True when this package/transport/day is opened in Admin → Capacity. */
  configured: boolean;
  capacity: number;
  used: number;
  /** Best remaining among departures that can fit typical need (for day tone). */
  remaining: number;
  departures: CalendarDepartureRemaining[];
};

function departuresRemainingForDay(
  slotCapacity: number,
  busy: Busy[],
  departures: DepartureSlot[],
  packageSlug: string,
  transport: "shared" | "vip",
  date: string,
): CalendarDepartureRemaining[] {
  if (!isBookableDate(date)) {
    return departures.map((slot) => ({ time: slot.time, remaining: 0 }));
  }
  return departures
    .map((slot) => {
      const used = usedDuring(busy, slot, packageSlug, transport);
      const remaining = Math.max(0, slotCapacity - used);
      return { time: slot.time, remaining };
    })
    .filter((dep) => dep.remaining > 0);
}

/** Day is open if any departure still has seats (calendar uses guestNeed separately). */
function bestDayRemaining(deps: CalendarDepartureRemaining[]): number {
  if (deps.length === 0) return 0;
  return Math.max(...deps.map((d) => d.remaining));
}

function slotStatuses(
  slotCapacity: number,
  busy: Busy[],
  departures: DepartureSlot[],
  packageSlug: string,
  transport: "shared" | "vip",
  need: number,
): TimeSlotStatus[] {
  const rows = departures.map((slot) => {
    const used = usedDuring(busy, slot, packageSlug, transport);
    const remaining = Math.max(0, slotCapacity - used);
    return {
      time: slot.time,
      remaining,
      capacity: slotCapacity,
      available: need <= remaining,
    };
  });
  return rows.filter((slot) => slot.remaining > 0);
}

/** Visitor month grid: per-day departures + best remaining (matches pickup-time check). */
export async function getCalendarDaysForMonth(
  packageSlug: string,
  transport: "vip" | "shared",
  yearMonth: string,
  bucket: DurationBucket,
): Promise<VisitorCalendarDay[]> {
  const [days, busyByDate, scheduleIndex] = await Promise.all([
    getOccupancyForMonth(packageSlug, transport, yearMonth),
    loadBusyByDate(),
    loadAvailabilityScheduleIndex(),
  ]);
  return days.map((occ) => {
    const schedule = scheduleIndex.get(availabilityScheduleKey(occ.date, packageSlug, transport));
    const departures = resolveDepartureSlots(bucket, schedule?.departureTimes);
    const busy = busyByDate.get(occ.date) ?? [];
    const departureRows = departuresRemainingForDay(
      occ.capacity,
      busy,
      departures,
      packageSlug,
      transport,
      occ.date,
    );
    let remaining = bestDayRemaining(departureRows);
    // Align with admin occupancy when slot-level overlap data is empty but the day is open.
    if (occ.configured && occ.capacity > 0 && remaining === 0 && occ.remaining > 0) {
      remaining = occ.remaining;
    }
    return {
      date: occ.date,
      configured: occ.configured,
      capacity: occ.capacity,
      used: occ.used,
      remaining: occ.configured ? remaining : 0,
      departures: occ.configured ? departureRows : [],
    };
  });
}

function usedDuring(
  busy: Busy[],
  slot: DepartureSlot,
  packageSlug: string,
  transport: "shared" | "vip",
): number {
  const start = minutesOf(slot.time);
  const end = start + slot.hours * 60;
  if (transport === "vip") {
    return busy.filter((b) => b.transport === "vip" && rangesOverlap(start, end, b.start, b.end)).length;
  }
  return busy
    .filter(
      (b) =>
        b.transport === "shared" &&
        b.packageSlug === packageSlug &&
        rangesOverlap(start, end, b.start, b.end),
    )
    .reduce((sum, b) => sum + b.guests, 0);
}

export async function listTimeSlots(input: {
  date: string;
  packageSlug: string;
  transport: "vip" | "shared";
  bucket: DurationBucket;
  need: number;
}): Promise<TimeSlotStatus[]> {
  const scheduleIndex = await loadAvailabilityScheduleIndex();
  const schedule = scheduleIndex.get(
    availabilityScheduleKey(input.date, input.packageSlug, input.transport),
  );
  const departures = resolveDepartureSlots(input.bucket, schedule?.departureTimes);

  if (!isBookableDate(input.date)) {
    return [];
  }
  const [occ, busy] = await Promise.all([
    getOccupancy(input.date, input.packageSlug, input.transport),
    busyOnDate(input.date),
  ]);
  return slotStatuses(occ.capacity, busy, departures, input.packageSlug, input.transport, input.need);
}

export async function assertStartTime(input: {
  date: string;
  packageSlug: string;
  transport: "shared" | "vip";
  bucket: DurationBucket;
  startTime: string;
  need: number;
}): Promise<void> {
  if (!isBookableDate(input.date)) {
    throw new Error("Book at least one day ahead. Same-day tours are closed.");
  }
  if (!isStartTime(input.startTime)) {
    throw new Error("Pick a pickup time.");
  }
  const offered = resolveDepartureSlots(
    input.bucket,
    (await loadAvailabilityScheduleIndex()).get(
      availabilityScheduleKey(input.date, input.packageSlug, input.transport),
    )?.departureTimes,
  );
  if (!offered.some((slot) => slot.time === input.startTime)) {
    throw new Error("That pickup time is not offered on this date.");
  }
  const slots = await listTimeSlots(input);
  const slot = slots.find((s) => s.time === input.startTime);
  if (!slot) {
    throw new Error(`Pickup at ${input.startTime} is fully booked. Choose another time or date.`);
  }
  if (!slot.available) {
    throw new Error(
      `Pickup at ${input.startTime} has ${slot.remaining} spot(s) left — not enough for your group.`,
    );
  }
}