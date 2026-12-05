import type { OrderLineRecord, OrderRecord } from "@/lib/booking/get-order";

export function jakartaYearMonthIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()).slice(0, 7);
}

/** Pick package + transport that best match existing order lines for the slot calendar. */
export function pickOrdersSlotDefaults(
  orders: OrderRecord[],
  lines: OrderLineRecord[],
  packageSlugs: readonly string[],
): { packageSlug: string; transport: "shared" | "vip" } {
  const allowed = new Set(packageSlugs);
  const lineCounts = new Map<string, number>();
  for (const line of lines) {
    const slug = line.packageSlug?.trim();
    if (!slug || !allowed.has(slug)) continue;
    lineCounts.set(slug, (lineCounts.get(slug) ?? 0) + 1);
  }

  let packageSlug = packageSlugs[0] ?? "";
  let best = 0;
  for (const [slug, count] of lineCounts) {
    if (count > best) {
      best = count;
      packageSlug = slug;
    }
  }

  let shared = 0;
  let vip = 0;
  for (const order of orders) {
    const mode = (order.transport ?? "shared").toLowerCase();
    if (mode === "vip") vip += 1;
    else shared += 1;
  }
  const transport: "shared" | "vip" = vip > shared ? "vip" : "shared";
  return { packageSlug, transport };
}