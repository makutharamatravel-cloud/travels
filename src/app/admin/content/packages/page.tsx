import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PackagesEditor } from "@/components/admin/PackagesEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { resolvePackageHeroImage } from "@/lib/package-images";
import { getSheetRows } from "@/lib/sheets/rows";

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
      description="Judul, harga, popular home (guest favorites), dan foto — satu bahasa di Sheet; terjemahan pengunjung otomatis."
    >
      <PackagesEditor rows={rows} heroPreviews={heroPreviews} />
    </AdminShell>
  );
}