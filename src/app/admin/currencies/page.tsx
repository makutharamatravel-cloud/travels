import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { CurrenciesEditor } from "@/components/admin/CurrenciesEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { getSettingsMap } from "@/lib/sheets/settings";

export const instant = false;

export default async function AdminCurrenciesPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const map = await getSettingsMap();
  const settings = Object.fromEntries(map.entries());

  return (
    <AdminShell
      title="Currencies"
      description="Mata uang di header (dropdown) — aktif, urutan, dan default pengunjung; tersimpan di tab settings."
    >
      <CurrenciesEditor settings={settings} />
    </AdminShell>
  );
}