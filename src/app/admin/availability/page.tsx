import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminKpi } from "@/components/admin/admin-ui";
import { AvailabilityOverrides } from "@/components/admin/AvailabilityOverrides";
import { CapacityOutlook } from "@/components/admin/CapacityOutlook";
import { getOccupancyGrid } from "@/lib/booking/occupancy";
import { listAvailabilityOverrides } from "@/lib/sheets/availability-admin";
import { RENTAL_VEHICLES, rentalPackageSlug } from "@/lib/car-rental/catalog";
import { getPackages } from "@/lib/sheets/packages";
import { getNumberSetting, getSetting } from "@/lib/sheets/settings";
import { isAdminAuthenticated } from "@/lib/admin/session";

export const instant = false;

const OUTLOOK_DAYS = 42;

export default async function AdminAvailabilityPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  const packages = await getPackages();
  const packageOptions = [
    ...packages.map((p) => ({ slug: p.slug, name: p.name })),
    ...RENTAL_VEHICLES.map((car) => ({
      slug: rentalPackageSlug(car.slug),
      name: `Sewa · ${car.name}`,
    })),
  ];
  const slugs = packageOptions.map((p) => p.slug);
  const sharedDefault = await getNumberSetting("shared_guests_per_day", 12);
  const vipDefault = await getNumberSetting("vip_cars_per_day", 3);
  const rate = await getSetting("usd_to_idr_rate", "16000");
  const overrides = await listAvailabilityOverrides();

  const grid = await getOccupancyGrid(slugs, OUTLOOK_DAYS);

  return (
    <AdminShell
      title="Capacity & availability"
      description="Overrides change limits; orders fill slots. Full dates are blocked on the public booking form."
    >
      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <AdminKpi label="Shared guests / day (default)" value={String(sharedDefault)} />
        <AdminKpi label="VIP cars / day (default)" value={String(vipDefault)} />
        <AdminKpi label="USD → IDR" value={rate} />
      </div>

      <AvailabilityOverrides
        packages={packageOptions}
        overrides={overrides}
      />

      <CapacityOutlook
        rows={grid}
        packages={packageOptions}
        dayCount={OUTLOOK_DAYS}
      />
    </AdminShell>
  );
}