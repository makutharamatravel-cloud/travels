import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { CapacityOutlook } from "@/components/admin/CapacityOutlook";
import { earliestBookableIso } from "@/lib/booking/lead-time";
import { getCapacityTemplates, getOccupancyGrid } from "@/lib/booking/occupancy";
import { listAvailabilityOverrides } from "@/lib/sheets/availability-admin";
import { RENTAL_VEHICLES, rentalPackageSlug } from "@/lib/car-rental/catalog";
import { getPackages } from "@/lib/sheets/packages";
import { isAdminAuthenticated } from "@/lib/admin/session";

export const instant = false;

const OUTLOOK_DAYS = 42;

export default async function AdminAvailabilityPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  const packages = await getPackages();
  const packageOptions = [
    ...packages.map((p) => ({ slug: p.slug, name: p.name, durationBucket: p.durationBucket })),
    ...RENTAL_VEHICLES.map((car) => ({
      slug: rentalPackageSlug(car.slug),
      name: `Sewa · ${car.name}`,
      durationBucket: "half" as const,
    })),
  ];
  const slugs = packageOptions.map((p) => p.slug);
  const overrides = await listAvailabilityOverrides();
  const minBookableDate = earliestBookableIso();
  const capacityTemplates = Object.fromEntries(
    [...(await getCapacityTemplates(slugs)).entries()].map(([slug, caps]) => [slug, caps]),
  );

  const grid = await getOccupancyGrid(slugs, OUTLOOK_DAYS);

  return (
    <AdminShell
      title="Capacity & availability"
      description="Buka hari di kalender supaya customer bisa booking. Hari tanpa jadwal tersimpan = 0 slot di website."
    >
      <CapacityOutlook
        rows={grid}
        packages={packageOptions}
        dayCount={OUTLOOK_DAYS}
        minBookableDate={minBookableDate}
        overrides={overrides}
        capacityTemplates={capacityTemplates}
      />
    </AdminShell>
  );
}