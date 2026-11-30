import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { ensureDestinationsTab } from "@/lib/sheets/ensure-tab";
import { upsertRowByKey } from "@/lib/sheets/sheet-crud";

export async function POST(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    const body = (await request.json()) as Record<string, string>;
    const slug = (body.slug ?? "").trim();
    if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });

    await ensureDestinationsTab();
    await upsertRowByKey("destinations", "slug", slug, {
      ...body,
      slug,
    });
    try {
      revalidatePath("/", "layout");
      revalidatePath("/destination", "layout");
      revalidatePath(`/destination/${slug}`, "page");
    } catch {
      /* non-fatal */
    }
    return Response.json({ ok: true });
  } catch (err) {
    let message = err instanceof Error ? err.message : "Gagal menyimpan ke Sheet.";
    if (message.toLowerCase().includes("unable to parse range")) {
      message +=
        " — pastikan tab «destinations» ada di spreadsheet (nama persis, huruf kecil), atau coba simpan lagi agar tab dibuat otomatis.";
    }
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}