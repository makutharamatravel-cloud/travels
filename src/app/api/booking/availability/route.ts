import { getOccupancy } from "@/lib/booking/occupancy";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const packageSlug = searchParams.get("package");
  const transport = searchParams.get("transport");

  if (!date || !packageSlug || !transport) {
    return Response.json({ ok: false, error: "Missing date, package, or transport." }, { status: 400 });
  }
  if (transport !== "vip" && transport !== "shared") {
    return Response.json({ ok: false, error: "Invalid transport." }, { status: 400 });
  }

  const occ = await getOccupancy(date, packageSlug, transport);
  return Response.json(
    { ok: true, availability: occ },
    { headers: { "Cache-Control": "no-store" } },
  );
}