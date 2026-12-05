import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PackageTiersEditor } from "@/components/admin/PackageTiersEditor";
import { PricingEditor } from "@/components/admin/PricingEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { isCarRentalPublic } from "@/lib/car-rental/public-feature";
import { getPriceAdjustments } from "@/lib/pricing/adjustments";
import { getPackages } from "@/lib/sheets/packages";

export const instant = false;

export default async function AdminPricingPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const [pricing, carRentalPublic, packages] = await Promise.all([
    getPriceAdjustments(),
    isCarRentalPublic(),
    getPackages(),
  ]);

  const tierPackages = packages.map((p) => ({ slug: p.slug, title: p.name }));

  return (
    <AdminShell
      title="Prices"
      description="Tier grup tur (IDR), upgrade VIP, tarif sewa mobil. Harga kartu tur dihitung dari tier; fallback di Packages jika tier kosong."
    >
      <div className="mb-8">
        <PackageTiersEditor packages={tierPackages} />
      </div>
      <PricingEditor
        vipUpgradeUsd={String(pricing.vipUpgradeUsd)}
        childPricePercent={String(pricing.childPricePercent)}
        carRentalPublic={carRentalPublic}
        cars={pricing.cars}
      />
    </AdminShell>
  );
}
