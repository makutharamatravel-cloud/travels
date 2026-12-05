import { earliestBookableIso } from "@/lib/booking/lead-time";
import {
  eachRentalDate,
  getRentalVehicle,
  isRentalCity,
  rentalDayCount,
  rentalPackageSlug,
  type RentalCity,
} from "@/lib/car-rental/catalog";
import { appendSheetRows } from "@/lib/sheets/append";
import { sheetDateIso } from "@/lib/booking/sheet-date";
import { getCachedSheetValues } from "@/lib/sheets/cached";
import { findOrderByIdempotencyKey } from "@/lib/sheets/update-order";
import { getPackages, type TourPackage } from "@/lib/sheets/packages";
import { getOrderById } from "@/lib/booking/get-order";
import { assertStartTime } from "@/lib/booking/time-occupancy";
import { isStartTime, slotsForBucket, withStartTime } from "@/lib/booking/time-slots";
import { getPriceAdjustments } from "@/lib/pricing/adjustments";
import { getTourQuote } from "@/lib/pricing/get-tour-quote";
import { getPackageTierMap } from "@/lib/sheets/package-price-tiers";

export type BookingLineInput = {
  packageSlug: string;
  tourDate: string;
  qty: number;
  adults?: number;
  children?: number;
};

export type BookingInput = {
  name: string;
  phone: string;
  email: string;
  pickup: string;
  transport: "vip" | "shared";
  notes?: string;
  lines: BookingLineInput[];
  /** Pickup time HH:mm. Required so two tours cannot overlap. */
  startTime?: string;
  idempotencyKey?: string;
};

export type CreatedOrder = {
  orderId: string;
  total: number;
  currency: string;
  lines: { packageSlug: string; title: string; tourDate: string; qty: number; subtotal: number }[];
};

function newOrderId(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
  return `ORD-${y}${m}${d}-${rand}`;
}

function packageMap(packages: TourPackage[]): Map<string, TourPackage> {
  return new Map(packages.map((p) => [p.slug, p]));
}

export function validateBooking(input: BookingInput): string | null {
  if (!input.name.trim()) return "Name is required.";
  if (!input.email.trim() || !input.email.includes("@")) return "Valid email is required.";
  if (!input.phone.trim() || input.phone.trim().length < 8) return "Phone number is required.";
  if (!input.pickup.trim()) return "Pickup point is required.";
  if (!["vip", "shared"].includes(input.transport)) return "Choose VIP or shared transport.";
  if (!input.lines.length) return "Select at least one tour package.";

  for (const line of input.lines) {
    if (!line.packageSlug) return "Each line needs a package.";
    if (!line.tourDate) return "Tour date is required.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(line.tourDate) || line.tourDate < earliestBookableIso()) {
      return "Book at least one day ahead. Same-day tours are closed.";
    }
    if (line.qty < 1 || line.qty > 30) return "Guest count must be between 1 and 30.";
    const adults = line.adults && line.adults > 0 ? line.adults : line.qty;
    const children = line.children && line.children > 0 ? line.children : 0;
    if (children > 0 && adults < 1) return "Children must travel with at least one adult.";
    if (adults + children > 30) return "Guest count must be between 1 and 30.";
  }
  if (!input.startTime || !isStartTime(input.startTime)) return "Pick a pickup time.";
  return null;
}

async function buildOrderPayload(input: BookingInput) {
  const packages = await getPackages();
  const bySlug = packageMap(packages);
  const adjustments = await getPriceAdjustments();
  const tierMap = await getPackageTierMap();
  const resolvedLines: CreatedOrder["lines"] = [];
  let total = 0;

  for (const line of input.lines) {
    const pkg = bySlug.get(line.packageSlug);
    if (!pkg) throw new Error(`Unknown package: ${line.packageSlug}`);
    const adults = line.adults && line.adults > 0 ? line.adults : line.qty;
    const children = line.children && line.children > 0 ? line.children : 0;
    const quote = await getTourQuote({
      packageSlug: line.packageSlug,
      adults,
      children,
      legacyPriceDisplay: pkg.price,
      tierTable: tierMap.get(line.packageSlug) ?? null,
    });
    const lineUsd = Math.round(quote.guestTotalUsd * 100) / 100;
    total += lineUsd;
    resolvedLines.push({
      packageSlug: line.packageSlug,
      title: pkg.name,
      tourDate: line.tourDate,
      qty: adults + children,
      subtotal: lineUsd,
    });
  }

  const transport = adjustments.vipEnabled && input.transport === "vip" ? "vip" : "shared";
  if (transport === "vip" && adjustments.vipUpgradeUsd > 0 && resolvedLines[0]) {
    const vipCharge = adjustments.vipUpgradeUsd;
    total += vipCharge;
    resolvedLines.push({
      packageSlug: "adjust:vip",
      title: "VIP private car",
      tourDate: resolvedLines[0].tourDate,
      qty: 1,
      subtotal: vipCharge,
    });
  }

  return { resolvedLines, total };
}

export async function createBookingOrder(input: BookingInput): Promise<CreatedOrder> {
  const validationError = validateBooking(input);
  if (validationError) throw new Error(validationError);

  if (input.idempotencyKey) {
    const existingId = await findOrderByIdempotencyKey(input.idempotencyKey);
    if (existingId) {
      const existing = await getOrderById(existingId);
      if (existing) {
        return {
          orderId: existing.order.orderId,
          total: Number.parseFloat(existing.order.total) || 0,
          currency: "USD",
          lines: existing.lines.map((l) => ({
            packageSlug: l.packageSlug,
            title: l.packageSlug,
            tourDate: l.tourDate,
            qty: Number.parseInt(l.qty, 10) || 1,
            subtotal: Number.parseFloat(l.subtotal) || 0,
          })),
        };
      }
    }
  }

  const adjustments = await getPriceAdjustments();
  const transport = adjustments.vipEnabled && input.transport === "vip" ? "vip" : "shared";
  const maxAttempts = 3;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const catalog = await getPackages();
      const bySlug = packageMap(catalog);
      for (const line of input.lines) {
        const pkg = bySlug.get(line.packageSlug);
        if (!pkg) throw new Error(`Unknown package: ${line.packageSlug}`);
        await assertStartTime({
          date: line.tourDate,
          packageSlug: line.packageSlug,
          transport,
          bucket: pkg.durationBucket,
          startTime: input.startTime!,
          need: transport === "vip" ? 1 : line.qty,
        });
      }
      const { resolvedLines, total } = await buildOrderPayload(input);

      const orderId = newOrderId();
      const createdAt = new Date().toISOString();
      const packageSlugs = resolvedLines.map((l) => l.packageSlug).join("|");

      const firstLine = input.lines[0]!;
      const guestAdults = firstLine.adults && firstLine.adults > 0 ? firstLine.adults : firstLine.qty;
      const guestChildren = firstLine.children && firstLine.children > 0 ? firstLine.children : 0;
      const guestNote = `Guests: ${guestAdults} adult, ${guestChildren} child`;
      const notesForSheet = [guestNote, input.notes?.trim() ?? ""].filter(Boolean).join("\n");

      await appendSheetRows("orders", [
        [
          orderId,
          createdAt,
          "pending_payment",
          input.name.trim(),
          input.phone.trim(),
          input.email.trim(),
          input.pickup.trim(),
          transport,
          packageSlugs,
          String(total),
          withStartTime(
            notesForSheet,
            input.startTime!,
            slotsForBucket(bySlug.get(firstLine.packageSlug)?.durationBucket ?? "half").find(
              (slot) => slot.time === input.startTime,
            )?.hours ?? 5,
          ),
          "",
          input.idempotencyKey ?? "",
          "",
          "",
        ],
      ]);

      await appendSheetRows(
        "order_lines",
        resolvedLines.map((line) => [
          orderId,
          line.packageSlug,
          line.tourDate,
          String(line.qty),
          String(line.subtotal),
        ]),
      );

      return { orderId, total, currency: "USD", lines: resolvedLines };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Booking failed.");
      if (!lastError.message.includes("capacity")) throw lastError;
      await new Promise((r) => setTimeout(r, 200 + attempt * 150));
    }
  }

  throw lastError ?? new Error("Could not reserve capacity. Try another date.");
}

export type CarRentalInput = {
  vehicleSlug: string;
  city: RentalCity;
  startDate: string;
  endDate: string;
  name: string;
  phone: string;
  email: string;
  pickup: string;
  notes?: string;
  idempotencyKey?: string;
};

const ACTIVE_CAR_STATUSES = new Set([
  "pending_payment",
  "proof_submitted",
  "paid",
  "confirmed",
  "assigned",
  "completed",
]);

async function assertCarFleet(packageSlug: string, dates: string[], fleetSize: number): Promise<void> {
  const [orders, orderLines] = await Promise.all([
    getCachedSheetValues("orders"),
    getCachedSheetValues("order_lines"),
  ]);
  if (orders.length < 2 || orderLines.length < 2) return;

  const orderHeaders = orders[0].map((h) => h.trim().toLowerCase());
  const idIdx = orderHeaders.indexOf("id") >= 0 ? orderHeaders.indexOf("id") : orderHeaders.indexOf("order_id");
  const statusIdx = orderHeaders.indexOf("status");
  const active = new Set<string>();
  for (let i = 1; i < orders.length; i++) {
    const id = orders[i][idIdx];
    const status = (orders[i][statusIdx] ?? "").toLowerCase();
    if (id && ACTIVE_CAR_STATUSES.has(status)) active.add(id);
  }

  const lineHeaders = orderLines[0].map((h) => h.trim().toLowerCase());
  const lineOrderIdx = lineHeaders.indexOf("order_id");
  const linePkgIdx = lineHeaders.indexOf("package_slug");
  const lineDateIdx = lineHeaders.indexOf("tour_date");
  const usedByDate = new Map<string, number>();
  for (let i = 1; i < orderLines.length; i++) {
    const row = orderLines[i];
    if (!active.has(row[lineOrderIdx] ?? "")) continue;
    if (row[linePkgIdx] !== packageSlug) continue;
    const date = sheetDateIso(row[lineDateIdx]);
    if (!date) continue;
    usedByDate.set(date, (usedByDate.get(date) ?? 0) + 1);
  }

  let availability: string[][] = [];
  try {
    availability = await getCachedSheetValues("availability");
  } catch {
    availability = [];
  }
  const capByDate = carCapacityByDate(availability, packageSlug);

  for (const date of dates) {
    const used = usedByDate.get(date) ?? 0;
    const capacity = capByDate.get(date) ?? fleetSize;
    if (used >= capacity) {
      throw new Error(`This car is fully booked on ${date}. Choose another date or vehicle.`);
    }
  }
}

function carCapacityByDate(rows: string[][], packageSlug: string): Map<string, number> {
  const out = new Map<string, number>();
  if (rows.length < 2) return out;
  const headers = rows[0].map((h) => h.toLowerCase());
  const dateIdx = headers.indexOf("date");
  const pkgIdx = headers.indexOf("package_slug");
  const transportIdx = headers.indexOf("transport");
  const capIdx = headers.indexOf("capacity");
  if (dateIdx < 0 || pkgIdx < 0 || capIdx < 0) return out;
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row[pkgIdx] !== packageSlug) continue;
    if ((row[transportIdx] ?? "").toLowerCase() !== "vip") continue;
    const cap = Number.parseInt(row[capIdx] ?? "", 10);
    const date = sheetDateIso(row[dateIdx]);
    if (date && Number.isFinite(cap)) out.set(date, cap);
  }
  return out;
}

export async function createCarRentalOrder(input: CarRentalInput): Promise<CreatedOrder> {
  const vehicle = getRentalVehicle(input.vehicleSlug);
  if (!vehicle) throw new Error("Unknown vehicle.");
  const adjustments = await getPriceAdjustments();
  const dailyUsd = adjustments.cars.find((car) => car.slug === vehicle.slug)?.usdPerDay ?? vehicle.usdPerDay;
  if (!isRentalCity(input.city)) throw new Error("Choose a pickup city.");
  const days = rentalDayCount(input.startDate, input.endDate);
  if (!days) throw new Error("Rental must be 1–14 days, with the return on or after the start date.");
  if (input.startDate < earliestBookableIso()) {
    throw new Error("Book at least one day ahead. Same-day rentals are closed.");
  }
  if (!input.name.trim()) throw new Error("Name is required.");
  if (!input.email.trim() || !input.email.includes("@")) throw new Error("Valid email is required.");
  if (!input.phone.trim() || input.phone.trim().length < 8) throw new Error("Phone number is required.");
  if (!input.pickup.trim()) throw new Error("Pickup point is required.");

  if (input.idempotencyKey) {
    const existingId = await findOrderByIdempotencyKey(input.idempotencyKey);
    if (existingId) {
      const existing = await getOrderById(existingId);
      if (existing) {
        return {
          orderId: existing.order.orderId,
          total: Number.parseFloat(existing.order.total) || 0,
          currency: "USD",
          lines: existing.lines.map((l) => ({
            packageSlug: l.packageSlug,
            title: vehicle.name,
            tourDate: l.tourDate,
            qty: Number.parseInt(l.qty, 10) || 1,
            subtotal: Number.parseFloat(l.subtotal) || 0,
          })),
        };
      }
    }
  }

  const dates = eachRentalDate(input.startDate, days);
  const packageSlug = rentalPackageSlug(vehicle.slug);
  await assertCarFleet(packageSlug, dates, vehicle.fleetSize);

  const orderId = newOrderId();
  const total = dailyUsd * days;
  const notes = [
    `Car rental · ${vehicle.name}`,
    `City: ${input.city}`,
    `${input.startDate} → ${input.endDate} (${days} day${days === 1 ? "" : "s"})`,
    input.notes?.trim() ?? "",
  ]
    .filter(Boolean)
    .join(" · ");

  await appendSheetRows("orders", [
    [
      orderId,
      new Date().toISOString(),
      "pending_payment",
      input.name.trim(),
      input.phone.trim(),
      input.email.trim(),
      input.pickup.trim(),
      "vip",
      packageSlug,
      String(total),
      notes,
      "",
      input.idempotencyKey ?? "",
      "",
      "",
    ],
  ]);

  await appendSheetRows(
    "order_lines",
    dates.map((date) => [orderId, packageSlug, date, "1", String(dailyUsd)]),
  );

  return {
    orderId,
    total,
    currency: "USD",
    lines: dates.map((date) => ({
      packageSlug,
      title: vehicle.name,
      tourDate: date,
      qty: 1,
      subtotal: dailyUsd,
    })),
  };
}