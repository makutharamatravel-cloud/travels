import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrdersAdminView } from "@/components/admin/OrdersAdminView";
import { earliestBookableIso } from "@/lib/booking/lead-time";
import { jakartaYearMonthIso, pickOrdersSlotDefaults } from "@/lib/admin/orders-slot-defaults";
import { getOccupancyForMonth, getOccupancyGrid } from "@/lib/booking/occupancy";
import { listOrderLines, listOrders } from "@/lib/booking/get-order";
import { RENTAL_VEHICLES, rentalPackageSlug } from "@/lib/car-rental/catalog";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { getPackages } from "@/lib/sheets/packages";

export const instant = false;

const OUTLOOK_DAYS = 42;

export default async function AdminOrdersPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  const [orders, lines, packages] = await Promise.all([
    listOrders({ fresh: true }),
    listOrderLines({ fresh: true }),
    getPackages(),
  ]);

  const packageOptions = [
    ...packages.map((p) => ({ slug: p.slug, name: p.name })),
    ...RENTAL_VEHICLES.map((car) => ({
      slug: rentalPackageSlug(car.slug),
      name: `Sewa · ${car.name}`,
    })),
  ];
  const slugs = packageOptions.map((p) => p.slug);
  const occupancyRows = await getOccupancyGrid(slugs, OUTLOOK_DAYS);
  const slotDefaults = pickOrdersSlotDefaults(orders, lines, slugs);
  const outlookMonth = jakartaYearMonthIso();
  const initialMonthRows = await getOccupancyForMonth(
    slotDefaults.packageSlug,
    slotDefaults.transport,
    outlookMonth,
  );

  return (
    <AdminShell
      title="Orders"
      description="Daftar pesanan, ekspor CSV atau Excel, atau kalender slot terpakai vs kapasitas."
    >
      <OrdersAdminView
        orders={orders}
        lines={lines}
        occupancyRows={occupancyRows}
        packages={packageOptions}
        dayCount={OUTLOOK_DAYS}
        minBookableDate={earliestBookableIso()}
        slotDefaults={slotDefaults}
        initialMonthRows={initialMonthRows}
        outlookMonth={outlookMonth}
      />
    </AdminShell>
  );
}