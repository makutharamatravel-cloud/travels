import { isAdminAuthenticated } from "@/lib/admin/session";
import { deleteRowByKey, upsertRowByKey } from "@/lib/sheets/sheet-crud";

type CharacterBody = Record<string, string>;

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as CharacterBody;
  const slug = (body.slug ?? "").trim();
  if (!slug) return Response.json({ ok: false, error: "slug is required" }, { status: 400 });
  await upsertRowByKey("characters", "slug", slug, { ...body, slug, active: body.active ?? "true" });
  return Response.json({ ok: true });
}

export async function PATCH(request: Request) {
  return POST(request);
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim();
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });
  const removed = await deleteRowByKey("characters", "slug", slug);
  if (!removed) return Response.json({ ok: false, error: "Not found" }, { status: 404 });
  return Response.json({ ok: true });
}