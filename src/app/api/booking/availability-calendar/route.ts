import { getOccupancyForMonth } from "@/lib/booking/occupancy";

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

  const days = await getOccupancyForMonth(packageSlug, transport, month);
  return Response.json(
    {
      ok: true,
      month,
      days: days.map((d) => ({
        date: d.date,
        capacity: d.capacity,
        used: d.used,
        remaining: d.remaining,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}