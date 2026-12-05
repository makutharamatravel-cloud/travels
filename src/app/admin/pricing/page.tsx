import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PackageTiersEditor } from "@/components/admin/PackageTiersEditor";
import { PricingEditor } from "@/components/admin/PricingEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { getPriceAdjustments } from "@/lib/pricing/adjustments";
import { getPackages } from "@/lib/sheets/packages";

export const instant = false;

export default async function AdminPricingPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const [pricing, packages] = await Promise.all([getPriceAdjustments(), getPackages()]);

  const tierPackages = packages.map((p) => ({ slug: p.slug, title: p.name }));

  return (
    <AdminShell
      title="Prices"
      description="Harga tur yang dipakai situs. Diskon dihitung dari harga 1 pax. Tarif sewa mobil ada di menu Sewa mobil."
    >
      <div className="mb-8">
        <PackageTiersEditor packages={tierPackages} />
      </div>
      <PricingEditor
        vipEnabled={pricing.vipEnabled}
        vipUpgradeUsd={String(pricing.vipUpgradeUsd)}
      />
    </AdminShell>
  );
}
