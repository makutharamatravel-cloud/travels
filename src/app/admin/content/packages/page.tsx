import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PackagesEditor } from "@/components/admin/PackagesEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { resolvePackageHeroImage } from "@/lib/package-images";
import { getSheetRows } from "@/lib/sheets/rows";
import { packagePageSeeds } from "@/lib/tours/package-detail-seed";

export const instant = false;

export default async function AdminPackagesPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const rows = await getSheetRows("packages");
  const heroPreviews = Object.fromEntries(
    rows.filter((r) => r.slug).map((r) => [r.slug!, resolvePackageHeroImage(r)]),
  );

  return (
    <AdminShell
      title="Tour packages"
      description="Isi konten tur di sini, lalu pilih harga tier yang tampil di kartu tamu. Angka harganya diubah di menu Prices."
    >
      <PackagesEditor rows={rows} heroPreviews={heroPreviews} pageSeeds={packagePageSeeds()} />
    </AdminShell>
  );
}