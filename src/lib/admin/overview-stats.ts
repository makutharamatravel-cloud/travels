import { getOccupancyGrid } from "@/lib/booking/occupancy";
import { listOrderLines, listOrders, type OrderRecord } from "@/lib/booking/get-order";
import { listGuestFeedbackAdmin } from "@/lib/sheets/guest-feedback";
import { listInquiries } from "@/lib/sheets/inquiries";

const ACTIVE = new Set(["pending_payment", "proof_submitted", "paid", "confirmed", "assigned", "completed"]);
const NEEDS_OPS = new Set(["paid", "confirmed", "assigned"]);

function isoToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(base: Date, n: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export type UpcomingRow = {
  orderId: string;
  guest: string;
  tourDate: string;
  packageSlug: string;
  qty: number;
  transport: string;
  status: string;
  vehicleId: string;
  guideId: string;
};

export type FunnelStats = {
  checkoutTotal: number;
  paidOrBeyond: number;
  pendingPayment: number;
  assignedOrDone: number;
  pctPaid: number;
  pctAssigned: number;
};

export type WeekTransport = {
  vipCars: number;
  sharedGuests: number;
  vipOrders: number;
  sharedOrders: number;
};

export type OverviewStats = {
  counts: {
    pending_payment: number;
    paid: number;
    confirmed: number;
    assigned: number;
    completed: number;
    cancelled: number;
  };
  revenueUsd: number;
  toursToday: number;
  guestsToday: number;
  needsAssignment: number;
  upcoming: UpcomingRow[];
  tightCapacity: { date: string; packageSlug: string; transport: string; remaining: number }[];
  recentOrders: OrderRecord[];
  funnel: FunnelStats;
  weekTransport: WeekTransport;
  departuresByDay: { date: string; guests: number; tours: number }[];
  inquiriesUnread: number;
  inquiriesRecent: Awaited<ReturnType<typeof listInquiries>>;
  feedbackNew: number;
};

export async function getOverviewStats(packageSlugs: string[]): Promise<OverviewStats> {
  const [orders, lines, inquiries, feedback] = await Promise.all([
    listOrders(),
    listOrderLines(),
    listInquiries(),
    listGuestFeedbackAdmin(),
  ]);
  const orderById = new Map(orders.map((o) => [o.orderId, o]));
  const today = isoToday();
  const horizon = addDaysISO(new Date(), 14);
  const weekEnd = addDaysISO(new Date(), 6);

  const counts = {
    pending_payment: 0,
    paid: 0,
    confirmed: 0,
    assigned: 0,
    completed: 0,
    cancelled: 0,
  };

  let revenueUsd = 0;
  let needsAssignment = 0;

  for (const o of orders) {
    const s = (o.status || "pending_payment").toLowerCase() as keyof typeof counts;
    if (s in counts) counts[s] += 1;
    if (["paid", "confirmed", "assigned", "completed"].includes(s)) {
      revenueUsd += Number.parseFloat(o.total) || 0;
    }
    if (NEEDS_OPS.has(s) && (!o.vehicleId.trim() || !o.guideId.trim())) {
      needsAssignment += 1;
    }
  }

  const paidOrBeyond = counts.paid + counts.confirmed + counts.assigned + counts.completed;
  const checkoutTotal =
    counts.pending_payment + paidOrBeyond + counts.cancelled > 0
      ? counts.pending_payment + paidOrBeyond
      : 0;
  const assignedOrDone = counts.assigned + counts.completed;
  const funnel: FunnelStats = {
    checkoutTotal,
    paidOrBeyond,
    pendingPayment: counts.pending_payment,
    assignedOrDone,
    pctPaid: checkoutTotal ? Math.round((paidOrBeyond / checkoutTotal) * 100) : 0,
    pctAssigned: paidOrBeyond ? Math.round((assignedOrDone / paidOrBeyond) * 100) : 0,
  };

  let toursToday = 0;
  let guestsToday = 0;
  const upcoming: UpcomingRow[] = [];
  const weekTransport: WeekTransport = {
    vipCars: 0,
    sharedGuests: 0,
    vipOrders: 0,
    sharedOrders: 0,
  };
  const seenVipOrders = new Set<string>();
  const seenSharedOrders = new Set<string>();

  const dayMap = new Map<string, { guests: number; tours: number }>();
  for (let d = 0; d < 7; d++) {
    const iso = addDaysISO(new Date(), d);
    dayMap.set(iso, { guests: 0, tours: 0 });
  }

  for (const line of lines) {
    const order = orderById.get(line.orderId);
    if (!order) continue;
    const status = order.status.toLowerCase();
    if (!ACTIVE.has(status)) continue;
    const qty = Number.parseInt(line.qty, 10) || 0;
    const transport = order.transport.toLowerCase();

    if (line.tourDate === today) {
      toursToday += 1;
      guestsToday += qty;
    }
    if (line.tourDate >= today && line.tourDate <= horizon) {
      upcoming.push({
        orderId: line.orderId,
        guest: order.name,
        tourDate: line.tourDate,
        packageSlug: line.packageSlug,
        qty,
        transport: order.transport,
        status: order.status,
        vehicleId: order.vehicleId,
        guideId: order.guideId,
      });
    }

    if (line.tourDate >= today && line.tourDate <= weekEnd) {
      const bucket = dayMap.get(line.tourDate);
      if (bucket) {
        bucket.tours += 1;
        bucket.guests += transport === "shared" ? qty : Math.max(qty, 1);
      }
      if (transport === "vip") {
        weekTransport.vipCars += 1;
        if (!seenVipOrders.has(line.orderId)) {
          seenVipOrders.add(line.orderId);
          weekTransport.vipOrders += 1;
        }
      } else {
        weekTransport.sharedGuests += qty;
        if (!seenSharedOrders.has(line.orderId)) {
          seenSharedOrders.add(line.orderId);
          weekTransport.sharedOrders += 1;
        }
      }
    }
  }

  upcoming.sort((a, b) => a.tourDate.localeCompare(b.tourDate) || a.orderId.localeCompare(b.orderId));

  const departuresByDay = [...dayMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, guests: v.guests, tours: v.tours }));

  const occupancy = packageSlugs.length ? await getOccupancyGrid(packageSlugs.slice(0, 2), 7) : [];
  const tightCapacity = occupancy
    .filter((o) => o.remaining <= 2)
    .sort((a, b) => a.remaining - b.remaining || a.date.localeCompare(b.date))
    .slice(0, 6)
    .map((o) => ({
      date: o.date,
      packageSlug: o.packageSlug,
      transport: o.transport,
      remaining: o.remaining,
    }));

  const recentOrders = [...orders]
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .slice(0, 5);

  const inquiriesUnread = inquiries.filter((i) => i.status !== "read").length;
  const feedbackNew = feedback.filter((f) => f.status === "new").length;

  return {
    counts,
    revenueUsd,
    toursToday,
    guestsToday,
    needsAssignment,
    upcoming: upcoming.slice(0, 8),
    tightCapacity,
    recentOrders,
    funnel,
    weekTransport,
    departuresByDay,
    inquiriesUnread,
    inquiriesRecent: inquiries.slice(0, 3),
    feedbackNew,
  };
}