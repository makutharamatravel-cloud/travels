import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { DestinationsEditor } from "@/components/admin/DestinationsEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import fs from "fs";
import path from "path";
import { destinationsPublicDir, resolveDestinationImage } from "@/lib/destination-images";
import { getAdminDestinationRows } from "@/lib/sheets/destinations";
import { getSheetRows } from "@/lib/sheets/rows";

export const instant = false;

export default async function AdminDestinationsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const destinations = await getAdminDestinationRows();
  const sheetRows = await getSheetRows("destinations");
  const rowBySlug = new Map(sheetRows.filter((r) => r.slug).map((r) => [r.slug!, r] as const));
  const slugSet = new Set<string>([
    ...destinations.map((d) => d.slug),
    ...sheetRows.map((r) => r.slug).filter(Boolean) as string[],
  ]);
  const destDir = destinationsPublicDir();
  if (fs.existsSync(destDir)) {
    for (const file of fs.readdirSync(destDir)) {
      const base = path.parse(file).name;
      if (base) slugSet.add(base);
    }
  }
  const imagePreviews = Object.fromEntries(
    [...slugSet].map((slug) => {
      const row = rowBySlug.get(slug);
      return [slug, resolveDestinationImage({ slug, image_url: row?.image_url ?? "" })];
    }),
  );

  return (
    <AdminShell
      title="Destinations"
      description="Peta Indonesia di homepage — aktifkan destinasi siap (Jakarta dulu); marker di pulau Jawa."
    >
      <DestinationsEditor destinations={destinations} imagePreviews={imagePreviews} sheetRows={sheetRows} />
    </AdminShell>
  );
}