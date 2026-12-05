import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { CarRentalEditor } from "@/components/admin/CarRentalEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { isCarRentalPublic } from "@/lib/car-rental/public-feature";
import { getPriceAdjustments } from "@/lib/pricing/adjustments";

export const instant = false;

export default async function AdminCarRentalPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const [pricing, carRentalPublic] = await Promise.all([getPriceAdjustments(), isCarRentalPublic()]);

  return (
    <AdminShell
      title="Sewa mobil"
      description="Tarif harian, foto, dan deskripsi armada di halaman /car-rental."
    >
      <CarRentalEditor carRentalPublic={carRentalPublic} cars={pricing.cars} />
    </AdminShell>
  );
}
