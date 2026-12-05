import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import type { AdultTierCode } from "@/lib/pricing/tier-codes";
import { ADULT_TIER_CODES } from "@/lib/pricing/tier-codes";
import { parseIdrAmount, formatIdrInput } from "@/lib/pricing/parse-idr";
import {
  PACKAGE_PRICE_TIER_HEADERS,
  PACKAGE_PRICE_TIERS_TAB,
  tierRowsFromAdmin,
} from "@/lib/sheets/package-price-tiers";
import { getSheetValues } from "@/lib/sheets/append";
import { writeTabRows } from "@/lib/sheets/sheet-crud";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const all = await getSheetValues(PACKAGE_PRICE_TIERS_TAB);
  const headers = (all[0] ?? PACKAGE_PRICE_TIER_HEADERS).map((h) => String(h).trim().toLowerCase());
  const slugIdx = headers.indexOf("package_slug");
  const typeIdx = headers.indexOf("guest_type");
  const tierIdx = headers.indexOf("tier");
  const priceIdx = headers.indexOf("price_idr");

  const bySlug: Record<
    string,
    { adult: Partial<Record<AdultTierCode, string>>; childFlatIdr: string }
  > = {};

  for (let i = 1; i < all.length; i++) {
    const row = all[i];
    const slug = String(row[slugIdx] ?? "").trim();
    if (!slug) continue;
    if (!bySlug[slug]) {
      bySlug[slug] = { adult: {}, childFlatIdr: "" };
    }
    const guestType = String(row[typeIdx] ?? "").trim().toLowerCase();
    const tier = String(row[tierIdx] ?? "").trim().toLowerCase();
    const price = String(row[priceIdx] ?? "").trim();
    if (guestType === "child") {
      bySlug[slug].childFlatIdr = price;
    } else if (ADULT_TIER_CODES.includes(tier as AdultTierCode)) {
      bySlug[slug].adult[tier as AdultTierCode] = price;
    }
  }

  return Response.json({ ok: true, tiersBySlug: bySlug });
}

type SaveBody = {
  package_slug: string;
  adult: Partial<Record<AdultTierCode, string>>;
  child_flat_idr: string;
};

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as SaveBody;
  const slug = body.package_slug?.trim();
  if (!slug) return Response.json({ ok: false, error: "package_slug required" }, { status: 400 });

  const adult: Partial<Record<AdultTierCode, number>> = {};
  for (const code of ADULT_TIER_CODES) {
    const raw = body.adult?.[code];
    const n = parseIdrAmount(typeof raw === "string" ? raw : String(raw ?? ""));
    if (n > 0) adult[code] = n;
  }
  const childFlatIdr = parseIdrAmount(body.child_flat_idr ?? "");

  const all = await getSheetValues(PACKAGE_PRICE_TIERS_TAB);
  const headers =
    all.length > 0
      ? all[0].map((h) => String(h).trim())
      : [...PACKAGE_PRICE_TIER_HEADERS];
  const slugIdx = headers.map((h) => h.toLowerCase()).indexOf("package_slug");

  const kept: string[][] = [headers];
  for (let i = 1; i < all.length; i++) {
    const row = all[i];
    if (slugIdx >= 0 && String(row[slugIdx] ?? "").trim() === slug) continue;
    kept.push(row);
  }

  const newRows = tierRowsFromAdmin(slug, adult, childFlatIdr);
  for (const row of newRows) {
    const padded = [...row];
    while (padded.length < headers.length) padded.push("");
    kept.push(padded);
  }

  await writeTabRows(PACKAGE_PRICE_TIERS_TAB, kept);
  revalidatePath("/", "layout");
  revalidatePath("/journeys");
  revalidatePath("/admin/pricing");

  return Response.json({
    ok: true,
    adult: Object.fromEntries(
      Object.entries(adult).map(([k, v]) => [k, formatIdrInput(v)]),
    ),
    child_flat_idr: formatIdrInput(childFlatIdr),
  });
}