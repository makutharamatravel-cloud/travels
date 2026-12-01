import {
  fallbackCalendarMonth,
  fallbackTimeSlots,
  sheetFallbackEnabled,
} from "@/lib/booking/booking-sheet-fallback";
import { getCalendarDaysForMonth, listTimeSlots } from "@/lib/booking/time-occupancy";
import { getPackageBySlug, type DurationBucket } from "@/lib/sheets/packages";

function parseDurationBucket(value: string | null): DurationBucket | null {
  if (value === "half" || value === "full" || value === "multi") return value;
  return null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const packageSlug = searchParams.get("package")?.trim() ?? "";
  const transport = searchParams.get("transport");
  const month = searchParams.get("month")?.trim() ?? "";
  const date = searchParams.get("date")?.trim() ?? "";
  const guests = Number.parseInt(searchParams.get("guests") ?? "1", 10);
  const bucketFromQuery = parseDurationBucket(searchParams.get("bucket")?.trim().toLowerCase() ?? null);

  if (!packageSlug || !/^\d{4}-\d{2}$/.test(month)) {
    return Response.json({ ok: false, error: "Missing package or month (YYYY-MM)." }, { status: 400 });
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

    const days = await getCalendarDaysForMonth(packageSlug, transport, month, bucket);

    let slots: Awaited<ReturnType<typeof listTimeSlots>> | undefined;
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && date.startsWith(month)) {
      const need = transport === "vip" ? 1 : Math.max(1, guests);
      slots = await listTimeSlots({
        date,
        packageSlug,
        transport,
        bucket,
        need,
      });
    }

    return Response.json(
      { ok: true, month, days, slots: slots ?? null },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
  const message = err instanceof Error ? err.message : "Panel load failed.";
    if (sheetFallbackEnabled()) {
      const bucket =
        bucketFromQuery ?? (await getPackageBySlug(packageSlug))?.durationBucket ?? "half";
      const days = fallbackCalendarMonth(month, bucket, transport);
      let slots = null;
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && date.startsWith(month)) {
        const need = transport === "vip" ? 1 : Math.max(1, guests);
        slots = fallbackTimeSlots(date, bucket, transport, need);
      }
      return Response.json(
        { ok: true, month, days, slots, fallback: true, warning: message },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    return Response.json({ ok: false, error: message }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}