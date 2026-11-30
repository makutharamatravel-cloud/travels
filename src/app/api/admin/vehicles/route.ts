import { isAdminAuthenticated } from "@/lib/admin/session";
import { deleteRowByKey, upsertRowByKey } from "@/lib/sheets/sheet-crud";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as Record<string, string>;
  const id = (body.id ?? "").trim();
  if (!id) return Response.json({ ok: false, error: "id is required" }, { status: 400 });
  await upsertRowByKey("vehicles", "id", id, { ...body, id, active: body.active ?? "true" });
  return Response.json({ ok: true });
}

export async function PATCH(request: Request) {
  return POST(request);
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) return Response.json({ ok: false, error: "id required" }, { status: 400 });
  const removed = await deleteRowByKey("vehicles", "id", id);
  if (!removed) return Response.json({ ok: false, error: "Not found" }, { status: 404 });
  return Response.json({ ok: true });
}