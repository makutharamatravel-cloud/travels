import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { InspirationEditor } from "@/components/admin/InspirationEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { loadInspirationStore } from "@/lib/sheets/inspiration";

export const instant = false;

export default async function AdminInspirationPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  let store: Awaited<ReturnType<typeof loadInspirationStore>> | null = null;
  try {
    store = await loadInspirationStore();
  } catch {
    store = null;
  }

  return (
    <AdminShell
      title="Inspiration"
      description="Artikel di halaman Inspiration. Atur tab, gambar, deskripsi, dan bacaan populer dari sini."
    >
      {store ? (
        <InspirationEditor posts={store.posts} tags={store.tags} />
      ) : (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-800">
          Halaman ini belum bisa memuat artikel. Muat ulang sebentar lagi. Kalau tetap kosong, cek koneksi Google Sheet.
        </p>
      )}
    </AdminShell>
  );
}
