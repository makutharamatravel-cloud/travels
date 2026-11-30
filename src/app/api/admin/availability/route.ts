import { isAdminAuthenticated } from "@/lib/admin/session";
import {
  deleteAvailabilityOverride,
  listAvailabilityOverrides,
  upsertAvailabilityOverride,
} from "@/lib/sheets/availability-admin";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const overrides = await listAvailabilityOverrides();
  return Response.json({ ok: true, overrides });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as {
    date?: string;
    package_slug?: string;
    transport?: string;
    capacity?: number;
  };
  if (!body.date || !body.package_slug || !body.transport || body.capacity == null) {
    return Response.json({ ok: false, error: "Missing fields" }, { status: 400 });
  }
  const transport = body.transport.toLowerCase();
  if (transport !== "vip" && transport !== "shared") {
    return Response.json({ ok: false, error: "Invalid transport" }, { status: 400 });
  }
  const capacity = Number(body.capacity);
  if (!Number.isFinite(capacity) || capacity < 0) {
    return Response.json({ ok: false, error: "Invalid capacity" }, { status: 400 });
  }

  await upsertAvailabilityOverride({
    date: body.date,
    packageSlug: body.package_slug,
    transport,
    capacity,
  });
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(request.url);
  const date = url.searchParams.get("date");
  const packageSlug = url.searchParams.get("package_slug");
  const transport = url.searchParams.get("transport");
  if (!date || !packageSlug || !transport) {
    return Response.json({ ok: false, error: "Missing query params" }, { status: 400 });
  }
  if (transport !== "vip" && transport !== "shared") {
    return Response.json({ ok: false, error: "Invalid transport" }, { status: 400 });
  }
  const removed = await deleteAvailabilityOverride(date, packageSlug, transport);
  if (!removed) {
    return Response.json({ ok: false, error: "Override not found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}