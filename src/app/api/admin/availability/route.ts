import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { formatDepartureTimesInput } from "@/lib/booking/departure-times";
import {
  deleteAvailabilityOverride,
  eachAvailabilityDate,
  listAvailabilityOverrides,
  upsertAvailabilityOverride,
  upsertAvailabilityOverrideRange,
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
    end_date?: string;
    package_slug?: string;
    transport?: string;
    capacity?: number;
    departure_times?: string;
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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    return Response.json({ ok: false, error: "Invalid start date" }, { status: 400 });
  }
  const departureTimes =
    body.departure_times !== undefined ? formatDepartureTimesInput(body.departure_times) : undefined;

  const endDate = body.end_date?.trim();
  let daysWritten = 1;
  if (endDate && endDate !== body.date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate) || endDate < body.date) {
      return Response.json({ ok: false, error: "Invalid end date" }, { status: 400 });
    }
    const span = eachAvailabilityDate(body.date, endDate);
    if (span.length === 0) {
      return Response.json({ ok: false, error: "Date range too long (max 90 days)" }, { status: 400 });
    }
    daysWritten = await upsertAvailabilityOverrideRange({
      startDate: body.date,
      endDate,
      packageSlug: body.package_slug,
      transport,
      capacity,
      departureTimes,
    });
  } else {
    await upsertAvailabilityOverride({
      date: body.date,
      packageSlug: body.package_slug,
      transport,
      capacity,
      departureTimes,
    });
  }

  revalidatePath("/admin/availability");
  revalidatePath("/journeys", "layout");
  revalidatePath("/car-rental");
  return Response.json({ ok: true, days: daysWritten });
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
  revalidatePath("/admin/availability");
  revalidatePath("/journeys", "layout");
  revalidatePath("/car-rental");
  return Response.json({ ok: true });
}