import { getRentalVehicle } from "@/lib/car-rental/catalog";
import { getOrderUsageOnSlot } from "@/lib/booking/order-line-usage";
import { sheetDateIso } from "@/lib/booking/sheet-date";
import { getCachedSheetValues } from "@/lib/sheets/cached";

const ACTIVE_STATUSES = new Set([
  "pending_payment",
  "proof_submitted",
  "paid",
  "confirmed",
  "assigned",
  "completed",
]);

export type OccupancyResult = {
  date: string;
  packageSlug: string;
  transport: "vip" | "shared";
  /** True when a row exists on the availability sheet for this day. */
  configured: boolean;
  capacity: number;
  used: number;
  remaining: number;
};

type OccupancySnapshot = {
  settings: Map<string, string>;
  availabilityRows: string[][];
  orders: string[][];
  orderLines: string[][];
};

const EMPTY_OCCUPANCY_SNAPSHOT: OccupancySnapshot = {
  settings: new Map(),
  availabilityRows: [],
  orders: [],
  orderLines: [],
};

async function loadSnapshot(): Promise<OccupancySnapshot> {
  try {
    const [settingsRows, availabilityRows, orders, orderLines] = await Promise.all([
      getCachedSheetValues("settings"),
      getCachedSheetValues("availability"),
      getCachedSheetValues("orders"),
      getCachedSheetValues("order_lines"),
    ]);

    const settings = new Map<string, string>();
    for (let i = 1; i < settingsRows.length; i++) {
      const key = (settingsRows[i][0] ?? "").toLowerCase();
      if (key) settings.set(key, settingsRows[i][1] ?? "");
    }

    return { settings, availabilityRows, orders, orderLines };
  } catch {
    return EMPTY_OCCUPANCY_SNAPSHOT;
  }
}

function settingNumber(settings: Map<string, string>, key: string, fallback: number): number {
  const raw = settings.get(key.toLowerCase());
  if (!raw) return fallback;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}

function capacityOverride(
  snapshot: OccupancySnapshot,
  date: string,
  packageSlug: string,
  transport: string,
): number | null {
  const rows = snapshot.availabilityRows;
  if (rows.length < 2) return null;
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const dateIdx = headers.indexOf("date");
  const pkgIdx = headers.indexOf("package_slug");
  const transportIdx = headers.indexOf("transport");
  const capIdx = headers.indexOf("capacity");
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const slug = String(row[pkgIdx] ?? "").trim();
    if (
      sheetDateIso(row[dateIdx]) === date &&
      slug === packageSlug &&
      (row[transportIdx] ?? "").toLowerCase() === transport
    ) {
      const cap = Number.parseInt(row[capIdx] ?? "", 10);
      if (Number.isFinite(cap) && cap > 0) return cap;
    }
  }
  return null;
}

/** Suggested seats when opening a new day in admin (not used for public booking until saved). */
export function templateCapacity(
  snapshot: OccupancySnapshot,
  packageSlug: string,
  transport: "vip" | "shared",
): number {
  const perPkg = snapshot.settings.get(
    transport === "vip" ? `vip_capacity_${packageSlug}` : `shared_capacity_${packageSlug}`,
  );
  if (perPkg) {
    const n = Number.parseInt(perPkg, 10);
    if (Number.isFinite(n)) return n;
  }
  if (transport === "vip") {
    if (packageSlug.startsWith("car:")) {
      return getRentalVehicle(packageSlug.slice(4))?.fleetSize ?? 1;
    }
    return settingNumber(snapshot.settings, "vip_cars_per_day", 3);
  }
  return settingNumber(snapshot.settings, "shared_guests_per_day", 12);
}

function computeUsed(
  snapshot: OccupancySnapshot,
  date: string,
  packageSlug: string,
  transport: "vip" | "shared",
): number {
  const { orders, orderLines } = snapshot;
  if (orders.length < 2 || orderLines.length < 2) return 0;

  const orderHeaders = orders[0].map((h) => h.trim().toLowerCase());
  const idIdx = orderHeaders.indexOf("id") >= 0 ? orderHeaders.indexOf("id") : orderHeaders.indexOf("order_id");
  const statusIdx = orderHeaders.indexOf("status");
  const transportIdx = orderHeaders.indexOf("transport");

  const activeOrders = new Map<string, { status: string; transport: string }>();
  for (let i = 1; i < orders.length; i++) {
    const row = orders[i];
    const orderId = row[idIdx];
    if (!orderId) continue;
    activeOrders.set(orderId, {
      status: (row[statusIdx] ?? "").toLowerCase(),
      transport: (row[transportIdx] ?? "").toLowerCase(),
    });
  }

  const lineHeaders = orderLines[0].map((h) => h.trim().toLowerCase());
  const lineOrderIdx = lineHeaders.indexOf("order_id");
  const linePkgIdx = lineHeaders.indexOf("package_slug");
  const lineDateIdx = lineHeaders.indexOf("tour_date");
  const lineQtyIdx = lineHeaders.indexOf("qty");

  let used = 0;
  for (let i = 1; i < orderLines.length; i++) {
    const row = orderLines[i];
    const orderId = row[lineOrderIdx];
    const meta = activeOrders.get(orderId);
    if (!meta || !ACTIVE_STATUSES.has(meta.status)) continue;
    if (meta.transport !== transport) continue;
    if (sheetDateIso(row[lineDateIdx]) !== date || String(row[linePkgIdx] ?? "").trim() !== packageSlug)
      continue;

    if (transport === "shared") {
      used += Number.parseInt(row[lineQtyIdx] ?? "0", 10) || 0;
    } else {
      used += 1;
    }
  }
  return used;
}

function occupancyFromSnapshot(
  snapshot: OccupancySnapshot,
  date: string,
  packageSlug: string,
  transport: "vip" | "shared",
): OccupancyResult {
  const override = capacityOverride(snapshot, date, packageSlug, transport);
  const configured = override !== null;
  const capacity = configured ? override : 0;
  const used = computeUsed(snapshot, date, packageSlug, transport);
  return {
    date,
    packageSlug,
    transport,
    configured,
    capacity,
    used,
    remaining: Math.max(0, capacity - used),
  };
}

export async function getCapacityTemplates(
  packageSlugs: string[],
): Promise<Map<string, { shared: number; vip: number }>> {
  const snapshot = await loadSnapshot();
  const map = new Map<string, { shared: number; vip: number }>();
  for (const slug of packageSlugs) {
    map.set(slug, {
      shared: templateCapacity(snapshot, slug, "shared"),
      vip: templateCapacity(snapshot, slug, "vip"),
    });
  }
  return map;
}

export async function getOccupancy(
  date: string,
  packageSlug: string,
  transport: "vip" | "shared",
): Promise<OccupancyResult> {
  const snapshot = await loadSnapshot();
  return occupancyFromSnapshot(snapshot, date, packageSlug, transport);
}

/** Admin table: one batch of Sheet reads for many date/package/transport cells. */
function parseYearMonth(month: string): { year: number; monthIndex: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(month.trim());
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const monthIndex = Number.parseInt(match[2], 10) - 1;
  if (!Number.isFinite(year) || monthIndex < 0 || monthIndex > 11) return null;
  return { year, monthIndex };
}

/** Visitor calendar: occupancy for each future day in a calendar month (one sheet snapshot). */
export async function getOccupancyForMonth(
  packageSlug: string,
  transport: "vip" | "shared",
  yearMonth: string,
): Promise<OccupancyResult[]> {
  const parsed = parseYearMonth(yearMonth);
  if (!parsed) return [];
  const snapshot = await loadSnapshot();
  const { year, monthIndex } = parsed;
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const results: OccupancyResult[] = [];
  for (let day = 1; day <= lastDay; day++) {
    const iso = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    results.push(occupancyFromSnapshot(snapshot, iso, packageSlug, transport));
  }
  return results;
}

export async function getOccupancyGrid(
  packageSlugs: string[],
  dayCount: number,
): Promise<OccupancyResult[]> {
  const snapshot = await loadSnapshot();
  const results: OccupancyResult[] = [];
  const todayIso = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const today = new Date(`${todayIso}T12:00:00`);

  for (let d = 0; d < dayCount; d++) {
    const date = new Date(today);
    date.setDate(today.getDate() + d);
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    for (const packageSlug of packageSlugs) {
      for (const transport of ["shared", "vip"] as const) {
        results.push(occupancyFromSnapshot(snapshot, iso, packageSlug, transport));
      }
    }
  }
  return results;
}

export async function assertCapacityForBooking(
  transport: "vip" | "shared",
  lines: { packageSlug: string; tourDate: string; qty: number }[],
  excludeOrderId?: string,
): Promise<void> {
  const snapshot = await loadSnapshot();

  for (const line of lines) {
    let occ = occupancyFromSnapshot(snapshot, line.tourDate, line.packageSlug, transport);
    let remaining = occ.remaining;

    if (excludeOrderId) {
      const freed = await getOrderUsageOnSlot(
        excludeOrderId,
        line.tourDate,
        line.packageSlug,
        transport,
      );
      remaining += freed;
    }

    const need = transport === "shared" ? line.qty : 1;
    if (need > remaining) {
      throw new Error(
        `Not enough capacity on ${line.tourDate} for ${line.packageSlug} (${transport}). ` +
          `${remaining} spot(s) left, you requested ${need}. Pick another date or VIP.`,
      );
    }
  }
}