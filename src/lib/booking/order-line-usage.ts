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

/** How much capacity one order uses on a given date/package (same transport). */
export async function getOrderUsageOnSlot(
  orderId: string,
  date: string,
  packageSlug: string,
  transport: "vip" | "shared",
): Promise<number> {
  const orders = await getCachedSheetValues("orders");
  const lines = await getCachedSheetValues("order_lines");
  if (orders.length < 2 || lines.length < 2) return 0;

  const orderHeaders = orders[0].map((h) => h.toLowerCase());
  const idIdx = orderHeaders.indexOf("id");
  const statusIdx = orderHeaders.indexOf("status");
  const transportIdx = orderHeaders.indexOf("transport");

  let orderTransport = "";
  let status = "";
  for (let i = 1; i < orders.length; i++) {
    if (orders[i][idIdx] === orderId) {
      orderTransport = (orders[i][transportIdx] ?? "").toLowerCase();
      status = (orders[i][statusIdx] ?? "").toLowerCase();
      break;
    }
  }
  if (!ACTIVE_STATUSES.has(status) || orderTransport !== transport) return 0;

  const lineHeaders = lines[0].map((h) => h.toLowerCase());
  const lineOrderIdx = lineHeaders.indexOf("order_id");
  const linePkgIdx = lineHeaders.indexOf("package_slug");
  const lineDateIdx = lineHeaders.indexOf("tour_date");
  const lineQtyIdx = lineHeaders.indexOf("qty");

  let usage = 0;
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    if (row[lineOrderIdx] !== orderId) continue;
    if (sheetDateIso(row[lineDateIdx]) !== date || row[linePkgIdx] !== packageSlug) continue;
    if (transport === "shared") {
      usage += Number.parseInt(row[lineQtyIdx] ?? "0", 10) || 0;
    } else {
      usage += 1;
    }
  }
  return usage;
}