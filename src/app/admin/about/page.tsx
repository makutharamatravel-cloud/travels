import { redirect } from "next/navigation";
import { AboutEditor } from "@/components/admin/AboutEditor";
import { AdminShell } from "@/components/admin/AdminShell";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { loadAboutStore } from "@/lib/sheets/about";

export const instant = false;

export default async function AdminAboutPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  let store: Awaited<ReturnType<typeof loadAboutStore>> | null = null;
  try {
    store = await loadAboutStore();
  } catch {
    store = null;
  }

  return (
    <AdminShell
      title="About us"
      description="Tiga poin bisnis dan galeri Inside the workshop & collection di halaman About."
    >
      {store ? (
        <AboutEditor store={store} />
      ) : (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-800">
          Halaman ini belum bisa memuat About. Muat ulang sebentar lagi. Kalau tetap kosong, cek koneksi Google Sheet.
        </p>
      )}
    </AdminShell>
  );
}
