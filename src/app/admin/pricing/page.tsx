import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PricingEditor } from "@/components/admin/PricingEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { getPriceAdjustments } from "@/lib/pricing/adjustments";

export const instant = false;

export default async function AdminPricingPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const pricing = await getPriceAdjustments();

  return (
    <AdminShell
      title="Prices"
      description="Upgrade VIP, harga anak, dan tarif sewa mobil. Harga paket tur di menu Packages."
    >
      <PricingEditor
        vipUpgradeUsd={String(pricing.vipUpgradeUsd)}
        childPricePercent={String(pricing.childPricePercent)}
        cars={pricing.cars}
      />
    </AdminShell>
  );
}
