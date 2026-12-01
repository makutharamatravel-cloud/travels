import { vehicleFromPackageSlug } from "@/lib/car-rental/catalog";
import { listOrderLines, listOrders, type OrderRecord } from "@/lib/booking/get-order";
import { phonesMatch } from "@/lib/booking/phone-match";
import { getPackages } from "@/lib/sheets/packages";

export type GuestOrderView = {
  orderId: string;
  status: string;
  createdAt: string;
  pickup: string;
  totalUsd: string;
  lines: { title: string; tourDate: string; qty: string }[];
};

export async function guestOrdersByContact(
  email: string,
  phone: string,
  locale: string,
): Promise<GuestOrderView[]> {
  const needle = email.trim().toLowerCase();
  if (!needle.includes("@") || phone.replace(/\D/g, "").length < 8) return [];
  const orders = await listOrders();
  const matched = orders.filter(
    (order) => order.email.trim().toLowerCase() === needle && phonesMatch(order.phone, phone),
  );
  return toGuestOrders(matched, locale);
}

export async function guestOrdersByOrderId(orderId: string, locale: string): Promise<GuestOrderView[]> {
  const normalized = orderId.trim();
  if (!/^ORD-\d{8}-[A-Za-z0-9]+$/i.test(normalized)) return [];
  const orders = await listOrders();
  const match = orders.find((order) => order.orderId.toLowerCase() === normalized.toLowerCase());
  if (!match) return [];
  return toGuestOrders([match], locale);
}

export async function guestOrdersByIds(ids: string[], locale: string): Promise<GuestOrderView[]> {
  if (ids.length === 0) return [];
  const wanted = new Set(ids);
  const orders = (await listOrders()).filter((order) => wanted.has(order.orderId));
  const views = await toGuestOrders(orders, locale);
  return ids.map((id) => views.find((order) => order.orderId === id)).filter((order): order is GuestOrderView => Boolean(order));
}

async function toGuestOrders(orders: OrderRecord[], locale: string): Promise<GuestOrderView[]> {
  if (orders.length === 0) return [];
  const [lines, packages] = await Promise.all([
    listOrderLines(),
    getPackages(locale === "id" ? "id" : "en"),
  ]);
  const names = new Map(packages.map((pkg) => [pkg.slug, pkg.name]));
  const wanted = new Set(orders.map((order) => order.orderId));
  const byOrder = new Map<string, GuestOrderView["lines"]>();
  for (const line of lines) {
    if (!wanted.has(line.orderId)) continue;
    const car = vehicleFromPackageSlug(line.packageSlug);
    const title =
      line.packageSlug === "adjust:vip"
        ? locale === "id"
          ? "Mobil VIP pribadi"
          : "VIP private car"
        : (car?.name ?? names.get(line.packageSlug) ?? line.packageSlug);
    const list = byOrder.get(line.orderId) ?? [];
    list.push({ title, tourDate: line.tourDate, qty: line.qty });
    byOrder.set(line.orderId, list);
  }
  return orders.map((order) => ({
    orderId: order.orderId,
    status: order.status,
    createdAt: order.createdAt,
    pickup: order.pickup,
    totalUsd: order.total,
    lines: byOrder.get(order.orderId) ?? [],
  }));
}
