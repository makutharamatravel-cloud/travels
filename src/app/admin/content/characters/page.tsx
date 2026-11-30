import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { CharactersEditor } from "@/components/admin/CharactersEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { getSheetRows } from "@/lib/sheets/rows";
import { resolveWayangImageForRow } from "@/lib/wayang-images";

export const instant = false;

export default async function AdminCharactersPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const rows = await getSheetRows("characters");
  const images = Object.fromEntries(
    rows
      .filter((r) => r.slug)
      .map((r) => [r.slug!, resolveWayangImageForRow(r)]),
  );

  return (
    <AdminShell
      title="Wayang characters"
      description="Halaman /wayang — synced with the characters tab."
    >
      <CharactersEditor rows={rows} images={images} />
    </AdminShell>
  );
}