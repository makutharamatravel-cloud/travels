import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { deleteOrdersFromSheets } from "@/lib/sheets/delete-order";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";

type Body = { orderIds?: string[] };

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Body;
    const orderIds = (body.orderIds ?? []).map((id) => String(id).trim()).filter(Boolean);
    if (orderIds.length === 0) {
      return Response.json({ ok: false, error: "No orders selected" }, { status: 400 });
    }
    if (orderIds.length > 100) {
      return Response.json({ ok: false, error: "Max 100 orders per request" }, { status: 400 });
    }

    const { deleted, failed } = await deleteOrdersFromSheets(orderIds);
    bustSheetTabCache("orders", "order_lines");
    revalidatePath("/admin/orders", "page");
    revalidatePath("/admin", "page");

    return Response.json({
      ok: failed.length === 0,
      deleted,
      failed,
      error:
        failed.length > 0
          ? `ID tidak ketemu di tab orders (sudah dihapus?): ${failed.join(", ")}`
          : undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Delete failed";
    console.error("[bulk-delete orders]", error);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}