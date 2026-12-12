import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PackageTiersEditor } from "@/components/admin/PackageTiersEditor";
import { PricingEditor } from "@/components/admin/PricingEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { getPriceAdjustments } from "@/lib/pricing/adjustments";
import { getSheetRows } from "@/lib/sheets/rows";

export const instant = false;

export default async function AdminPricingPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const [pricing, packageRows] = await Promise.all([getPriceAdjustments(), getSheetRows("packages")]);

  const tierPackages = packageRows
    .filter((row) => row.slug?.trim())
    .map((row) => ({
      slug: row.slug.trim(),
      title: (row.title_en || row.title_id || "").trim(),
    }))
    .sort((a, b) => {
      const aName = a.title || a.slug;
      const bName = b.title || b.slug;
      if (!a.title && b.title) return 1;
      if (a.title && !b.title) return -1;
      return aName.localeCompare(bName);
    });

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
