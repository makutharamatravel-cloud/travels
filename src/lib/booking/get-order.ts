import { getSheetValues } from "@/lib/sheets/append";
import { getCachedSheetValues } from "@/lib/sheets/cached";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";
import { trySheetRows } from "@/lib/sheets/try-sheet-read";

export type OrderRecord = {
  orderId: string;
  createdAt: string;
  status: string;
  name: string;
  phone: string;
  email: string;
  pickup: string;
  transport: string;
  packageSlugs: string;
  total: string;
  notes: string;
  paymentRef: string;
  idempotencyKey: string;
  vehicleId: string;
  guideId: string;
};

function col(row: string[], headers: string[], name: string): string {
  const idx = headers.indexOf(name);
  return idx >= 0 ? (row[idx] ?? "") : "";
}

export type OrderLineRecord = {
  orderId: string;
  packageSlug: string;
  tourDate: string;
  qty: string;
  subtotal: string;
};

async function readOrderLinesSheet(fresh: boolean): Promise<string[][]> {
  if (fresh) {
    bustSheetTabCache("order_lines");
    return trySheetRows(() => getSheetValues("order_lines"), "read order_lines (fresh)");
  }
  return trySheetRows(() => getCachedSheetValues("order_lines"), "read order_lines");
}

export async function listOrderLines(options?: { fresh?: boolean }): Promise<OrderLineRecord[]> {
  const lineRows = await readOrderLinesSheet(Boolean(options?.fresh));
  if (lineRows.length < 2) return [];
  const lineHeaders = lineRows[0].map((h) => h.trim().toLowerCase());
  return lineRows
    .slice(1)
    .filter((row) => row.some((c) => String(c).trim()))
    .map((row) => ({
      orderId: col(row, lineHeaders, "order_id"),
      packageSlug: col(row, lineHeaders, "package_slug"),
      tourDate: col(row, lineHeaders, "tour_date"),
      qty: col(row, lineHeaders, "qty"),
      subtotal: col(row, lineHeaders, "subtotal"),
    }))
    .filter((l) => l.orderId);
}

async function readOrdersSheet(fresh: boolean): Promise<string[][]> {
  if (fresh) {
    bustSheetTabCache("orders");
    return trySheetRows(() => getSheetValues("orders"), "read orders (fresh)");
  }
  return trySheetRows(() => getCachedSheetValues("orders"), "read orders");
}

/** Admin & post-mutation reads should pass `{ fresh: true }` to skip TTL cache. */
export async function listOrders(options?: { fresh?: boolean }): Promise<OrderRecord[]> {
  const rows = await readOrdersSheet(Boolean(options?.fresh));
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const data = rows.slice(1).filter((r) => r.some((c) => String(c).trim()));
  return data.map((row) => ({
    orderId: col(row, headers, "id"),
    createdAt: col(row, headers, "created_at"),
    status: col(row, headers, "status"),
    name: col(row, headers, "name"),
    phone: col(row, headers, "phone"),
    email: col(row, headers, "email"),
    pickup: col(row, headers, "pickup"),
    transport: col(row, headers, "transport"),
    packageSlugs: col(row, headers, "package_slugs"),
    total: col(row, headers, "total"),
    notes: col(row, headers, "notes"),
    paymentRef: col(row, headers, "payment_ref"),
    idempotencyKey: col(row, headers, "idempotency_key"),
    vehicleId: col(row, headers, "vehicle_id"),
    guideId: col(row, headers, "guide_id"),
  }));
}

export async function getOrderById(orderId: string): Promise<{
  order: OrderRecord;
  lines: OrderLineRecord[];
} | null> {
  const orders = await listOrders();
  const order = orders.find((o) => o.orderId === orderId);
  if (!order) return null;

  const lineRows = await getSheetValues("order_lines");
  if (lineRows.length < 2) {
    return { order, lines: [] };
  }
  const lineHeaders = lineRows[0].map((h) => h.trim().toLowerCase());
  const lines = lineRows
    .slice(1)
    .filter((row) => (row[lineHeaders.indexOf("order_id")] ?? "") === orderId)
    .map((row) => ({
      orderId,
      packageSlug: row[lineHeaders.indexOf("package_slug")] ?? "",
      tourDate: row[lineHeaders.indexOf("tour_date")] ?? "",
      qty: row[lineHeaders.indexOf("qty")] ?? "",
      subtotal: row[lineHeaders.indexOf("subtotal")] ?? "",
    }));

  return { order, lines };
}