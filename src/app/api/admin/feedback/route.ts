import { revalidatePath } from "next/cache";

import { isAdminAuthenticated } from "@/lib/admin/session";
import { listGuestFeedbackAdmin, updateGuestFeedbackStatus } from "@/lib/sheets/guest-feedback";

const ALLOWED = new Set(["new", "reviewed", "published", "rejected", "spam", "hidden"]);

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const items = await listGuestFeedbackAdmin();
  return Response.json({ ok: true, items });
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as { id?: string; status?: string; created_at?: string };
  const id = body.id?.trim() ?? "";
  const status = body.status?.trim().toLowerCase() ?? "";
  const createdAt = body.created_at?.trim() ?? "";
  if (!id || !ALLOWED.has(status)) {
    return Response.json({ ok: false, error: "Invalid payload" }, { status: 400 });
  }

  const updated = await updateGuestFeedbackStatus(id, status, createdAt || undefined);
  if (!updated) {
    return Response.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const items = await listGuestFeedbackAdmin();
  const tourSlug = items.find((i) => i.id === id)?.tourSlug;
  if (tourSlug) {
    revalidatePath(`/journeys/${tourSlug}`);
  }
  revalidatePath("/journeys");

  return Response.json({ ok: true });
}