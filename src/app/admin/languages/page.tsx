import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { LanguagesEditor } from "@/components/admin/LanguagesEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { getSettingsMap } from "@/lib/sheets/settings";

export const instant = false;

export default async function AdminLanguagesPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const map = await getSettingsMap();
  const settings = Object.fromEntries(map.entries());

  return (
    <AdminShell
      title="Languages"
      description="Aktifkan bahasa untuk pengunjung, urutan di switcher, dan bahasa default — tersimpan di tab settings."
    >
      <LanguagesEditor settings={settings} />
    </AdminShell>
  );
}