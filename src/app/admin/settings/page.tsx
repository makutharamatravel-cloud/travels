import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { SettingsEditor } from "@/components/admin/SettingsEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { getSettingsMap } from "@/lib/sheets/settings";

export const instant = false;

export default async function AdminSettingsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const map = await getSettingsMap();
  const settings = Object.fromEntries(map.entries());

  return (
    <AdminShell title="Site settings" description="Rekening pembayaran, kurs, dan angka saran kapasitas.">
      <SettingsEditor settings={settings} />
    </AdminShell>
  );
}