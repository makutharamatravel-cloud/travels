import { isAdminAuthenticated } from "@/lib/admin/session";
import { getOccupancyForMonth } from "@/lib/booking/occupancy";

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month")?.trim() ?? "";
  const packageSlug = searchParams.get("package")?.trim() ?? "";
  const transport = searchParams.get("transport")?.toLowerCase();

  if (!/^\d{4}-\d{2}$/.test(month)) {
    return Response.json({ ok: false, error: "Invalid month (use YYYY-MM)." }, { status: 400 });
  }
  if (!packageSlug) {
    return Response.json({ ok: false, error: "Missing package." }, { status: 400 });
  }
  if (transport !== "vip" && transport !== "shared") {
    return Response.json({ ok: false, error: "Invalid transport." }, { status: 400 });
  }

  const rows = await getOccupancyForMonth(packageSlug, transport, month);
  return Response.json({ ok: true, month, rows }, { headers: { "Cache-Control": "no-store" } });
}