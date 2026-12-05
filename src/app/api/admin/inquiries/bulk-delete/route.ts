import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { deleteInquiriesFromSheets, type InquiryDeleteKey } from "@/lib/sheets/inquiries";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";

type Body = { items?: InquiryDeleteKey[] };

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Body;
    const items = (body.items ?? [])
      .map((item) => ({
        createdAt: String(item.createdAt ?? "").trim(),
        email: String(item.email ?? "").trim(),
      }))
      .filter((item) => item.createdAt && item.email.includes("@"));

    if (items.length === 0) {
      return Response.json({ ok: false, error: "No inquiries selected" }, { status: 400 });
    }
    if (items.length > 100) {
      return Response.json({ ok: false, error: "Max 100 per request" }, { status: 400 });
    }

    const { deleted, failed } = await deleteInquiriesFromSheets(items);
    bustSheetTabCache("inquiries");
    revalidatePath("/admin/inquiries", "page");
    revalidatePath("/admin", "page");

    return Response.json({
      ok: failed.length === 0,
      deleted,
      failed,
      error:
        failed.length > 0 ? `Tidak ketemu di sheet: ${failed.length} baris` : undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Delete failed";
    console.error("[bulk-delete inquiries]", error);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}