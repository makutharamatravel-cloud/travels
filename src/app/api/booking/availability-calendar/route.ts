import { getCalendarDaysForMonth } from "@/lib/booking/time-occupancy";
import { getPackageBySlug } from "@/lib/sheets/packages";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const packageSlug = searchParams.get("package");
  const transport = searchParams.get("transport");
  const month = searchParams.get("month");

  if (!packageSlug || !transport || !month) {
    return Response.json({ ok: false, error: "Missing package, transport, or month (YYYY-MM)." }, { status: 400 });
  }
  if (transport !== "vip" && transport !== "shared") {
    return Response.json({ ok: false, error: "Invalid transport." }, { status: 400 });
  }

  const pkg = await getPackageBySlug(packageSlug);
  if (!pkg) {
    return Response.json({ ok: false, error: "Unknown package." }, { status: 404 });
  }

  try {
    const days = await getCalendarDaysForMonth(packageSlug, transport, month, pkg.durationBucket);
    return Response.json(
      { ok: true, month, days },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Calendar load failed.";
    return Response.json({ ok: false, error: message }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}