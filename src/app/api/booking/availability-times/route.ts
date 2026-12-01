import { listTimeSlots } from "@/lib/booking/time-occupancy";
import { getPackageBySlug, type DurationBucket } from "@/lib/sheets/packages";

function parseDurationBucket(value: string | null): DurationBucket | null {
  if (value === "half" || value === "full" || value === "multi") return value;
  return null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date")?.trim() ?? "";
  const packageSlug = searchParams.get("package")?.trim() ?? "";
  const transport = searchParams.get("transport");
  const guests = Number.parseInt(searchParams.get("guests") ?? "1", 10);
  const bucketFromQuery = parseDurationBucket(searchParams.get("bucket")?.trim().toLowerCase() ?? null);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !packageSlug) {
    return Response.json({ ok: false, error: "Missing date or package." }, { status: 400 });
  }
  if (transport !== "vip" && transport !== "shared") {
    return Response.json({ ok: false, error: "Invalid transport." }, { status: 400 });
  }

  try {
    const bucket =
      bucketFromQuery ?? (await getPackageBySlug(packageSlug))?.durationBucket ?? null;
    if (!bucket) {
      return Response.json({ ok: false, error: "Unknown package." }, { status: 404 });
    }

    const need = transport === "vip" ? 1 : Math.max(1, guests);
    const slots = await listTimeSlots({
      date,
      packageSlug,
      transport,
      bucket,
      need,
    });

    return Response.json({ ok: true, slots }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Availability check failed.";
    return Response.json({ ok: false, error: message }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
