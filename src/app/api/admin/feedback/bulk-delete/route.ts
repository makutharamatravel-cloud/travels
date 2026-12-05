import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import {
  deleteGuestFeedbackFromSheets,
  type GuestFeedbackDeleteKey,
} from "@/lib/sheets/guest-feedback";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";

type Body = { items?: GuestFeedbackDeleteKey[] };

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Body;
    const items = (body.items ?? [])
      .map((item) => ({
        id: String(item.id ?? "").trim(),
        createdAt: String(item.createdAt ?? "").trim(),
      }))
      .filter((item) => item.id && item.createdAt);

    if (items.length === 0) {
      return Response.json({ ok: false, error: "No reviews selected" }, { status: 400 });
    }
    if (items.length > 100) {
      return Response.json({ ok: false, error: "Max 100 per request" }, { status: 400 });
    }

    const { deleted, failed } = await deleteGuestFeedbackFromSheets(items);
    bustSheetTabCache("guest_feedback");
    revalidatePath("/admin/feedback", "page");
    revalidatePath("/admin", "page");
    revalidatePath("/journeys");

    return Response.json({
      ok: failed.length === 0,
      deleted,
      failed,
      error:
        failed.length > 0 ? `Tidak ketemu di sheet: ${failed.length} baris` : undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Delete failed";
    console.error("[bulk-delete feedback]", error);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}