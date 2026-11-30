import { getPackages } from "@/lib/sheets/packages";

export async function GET() {
  const packages = await getPackages();
  return Response.json({ ok: true, count: packages.length, packages });
}