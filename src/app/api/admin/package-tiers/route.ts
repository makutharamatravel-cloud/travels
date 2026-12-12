import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import type { AdultTierCode } from "@/lib/pricing/tier-codes";
import { ADULT_TIER_CODES } from "@/lib/pricing/tier-codes";
import { parseIdrAmount, formatIdrInput } from "@/lib/pricing/parse-idr";
import type { ExtraAdultTier } from "@/lib/pricing/tier-prices";
import {
  PACKAGE_PRICE_TIER_HEADERS,
  PACKAGE_PRICE_TIERS_TAB,
  tierRowsFromAdmin,
} from "@/lib/sheets/package-price-tiers";
import { getSheetValues } from "@/lib/sheets/append";
import { upsertSetting, writeTabRows } from "@/lib/sheets/sheet-crud";
import { getSetting } from "@/lib/sheets/settings";

const DEFAULT_TIER_KEY = "default_package_price_tiers";

type TierExtraPayload = { code: string; label: string; minPax: string; maxPax: string; priceIdr: string };

type TierTemplate = {
  adult: Partial<Record<AdultTierCode, string>>;
  childFlatIdr: string;
  extras: TierExtraPayload[];
};

function templateHasPrice(template: TierTemplate): boolean {
  if (parseIdrAmount(template.childFlatIdr) > 0) return true;
  if (template.extras.some((extra) => parseIdrAmount(extra.priceIdr) > 0)) return true;
  return ADULT_TIER_CODES.some((code) => parseIdrAmount(template.adult[code] ?? "") > 0);
}

function parseTierTemplate(raw: string): TierTemplate | null {
  if (!raw.trim()) return null;
  try {
    const data = JSON.parse(raw) as Partial<TierTemplate>;
    const adult: Partial<Record<AdultTierCode, string>> = {};
    for (const code of ADULT_TIER_CODES) {
      const price = String(data.adult?.[code] ?? "").replace(/[^\d]/g, "");
      if (parseIdrAmount(price) > 0) adult[code] = price;
    }
    const extras = (data.extras ?? [])
      .map((extra) => ({
        code: String(extra.code ?? "").trim(),
        label: String(extra.label ?? "").trim(),
        minPax: String(extra.minPax ?? "").replace(/[^\d]/g, ""),
        maxPax: String(extra.maxPax ?? "").replace(/[^\d]/g, ""),
        priceIdr: String(extra.priceIdr ?? "").replace(/[^\d]/g, ""),
      }))
      .filter((extra) => extra.label && extra.code && parseIdrAmount(extra.priceIdr) > 0);
    const template: TierTemplate = {
      adult,
      childFlatIdr: parseIdrAmount(String(data.childFlatIdr ?? "")) > 0
        ? String(data.childFlatIdr).replace(/[^\d]/g, "")
        : "",
      extras,
    };
    return templateHasPrice(template) ? template : null;
  } catch {
    return null;
  }
}

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }
  const all = await getSheetValues(PACKAGE_PRICE_TIERS_TAB);
  const headers = (all[0] ?? PACKAGE_PRICE_TIER_HEADERS).map((h) => String(h).trim().toLowerCase());
  const slugIdx = headers.indexOf("package_slug");
  const typeIdx = headers.indexOf("guest_type");
  const tierIdx = headers.indexOf("tier");
  const priceIdx = headers.indexOf("price_idr");

  const labelIdx = headers.indexOf("label");
  const minIdx = headers.indexOf("min_pax");
  const maxIdx = headers.indexOf("max_pax");

  const bySlug: Record<
    string,
    {
      adult: Partial<Record<AdultTierCode, string>>;
      childFlatIdr: string;
      extras: { code: string; label: string; minPax: string; maxPax: string; priceIdr: string }[];
    }
  > = {};

  for (let i = 1; i < all.length; i++) {
    const row = all[i];
    const slug = String(row[slugIdx] ?? "").trim();
    if (!slug) continue;
    if (!bySlug[slug]) {
      bySlug[slug] = { adult: {}, childFlatIdr: "", extras: [] };
    }
    const guestType = String(row[typeIdx] ?? "").trim().toLowerCase();
    const tier = String(row[tierIdx] ?? "").trim();
    const tierCode = tier.toLowerCase();
    const price = String(row[priceIdx] ?? "").trim();
    if (guestType === "child") {
      bySlug[slug].childFlatIdr = price;
    } else if (ADULT_TIER_CODES.includes(tierCode as AdultTierCode)) {
      bySlug[slug].adult[tierCode as AdultTierCode] = price;
    } else if (tier) {
      bySlug[slug].extras.push({
        code: tier,
        label: labelIdx >= 0 ? String(row[labelIdx] ?? "").trim() : tier,
        minPax: minIdx >= 0 ? String(row[minIdx] ?? "").trim() : "",
        maxPax: maxIdx >= 0 ? String(row[maxIdx] ?? "").trim() : "",
        priceIdr: price,
      });
    }
  }

  const defaultTiers = parseTierTemplate(await getSetting(DEFAULT_TIER_KEY));
  return Response.json({ ok: true, tiersBySlug: bySlug, defaultTiers }, { headers: NO_STORE });
}

type SaveExtra = { code?: string; label?: string; minPax?: string; maxPax?: string; priceIdr?: string };

type SaveBody = {
  package_slug?: string;
  adult: Partial<Record<AdultTierCode, string>>;
  child_flat_idr?: string;
  childFlatIdr?: string;
  extras?: SaveExtra[];
  intent?: "save-default";
};

function templateFromBody(body: SaveBody): TierTemplate {
  const adult: Partial<Record<AdultTierCode, string>> = {};
  for (const code of ADULT_TIER_CODES) {
    const price = String(body.adult?.[code] ?? "").replace(/[^\d]/g, "");
    if (parseIdrAmount(price) > 0) adult[code] = price;
  }
  const childRaw = body.child_flat_idr ?? body.childFlatIdr ?? "";
  const extras = (body.extras ?? [])
    .map((extra) => ({
      code: String(extra.code ?? "").trim(),
      label: String(extra.label ?? "").trim(),
      minPax: String(extra.minPax ?? "").replace(/[^\d]/g, ""),
      maxPax: String(extra.maxPax ?? "").replace(/[^\d]/g, ""),
      priceIdr: String(extra.priceIdr ?? "").replace(/[^\d]/g, ""),
    }))
    .filter((extra) => extra.label && extra.code && parseIdrAmount(extra.priceIdr) > 0);
  return {
    adult,
    childFlatIdr: parseIdrAmount(childRaw) > 0 ? String(childRaw).replace(/[^\d]/g, "") : "",
    extras,
  };
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as SaveBody;
  if (body.intent === "save-default") {
    const template = templateFromBody(body);
    if (!templateHasPrice(template)) {
      return Response.json({ ok: false, error: "Isi minimal satu harga sebelum menyimpan default." }, { status: 400 });
    }
    await upsertSetting(DEFAULT_TIER_KEY, JSON.stringify(template));
    return Response.json({ ok: true, defaultTiers: template });
  }
  const slug = body.package_slug?.trim();
  if (!slug) return Response.json({ ok: false, error: "package_slug required" }, { status: 400 });

  const adult: Partial<Record<AdultTierCode, number>> = {};
  for (const code of ADULT_TIER_CODES) {
    const raw = body.adult?.[code];
    const n = parseIdrAmount(typeof raw === "string" ? raw : String(raw ?? ""));
    if (n > 0) adult[code] = n;
  }
  const childFlatIdr = parseIdrAmount(body.child_flat_idr ?? "");
  const extras: ExtraAdultTier[] = [];
  for (const extra of body.extras ?? []) {
    const minAdults = Number.parseInt(String(extra.minPax ?? ""), 10);
    const maxRaw = String(extra.maxPax ?? "").trim();
    const maxAdults = maxRaw ? Number.parseInt(maxRaw, 10) : null;
    const priceIdr = parseIdrAmount(extra.priceIdr ?? "");
    const label = (extra.label ?? "").trim();
    const code = (extra.code ?? "").trim() || `custom_${label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
    if (!label || !Number.isFinite(minAdults) || minAdults < 1 || priceIdr <= 0) continue;
    if (maxAdults != null && (!Number.isFinite(maxAdults) || maxAdults < minAdults)) continue;
    if (ADULT_TIER_CODES.includes(code as AdultTierCode)) continue;
    extras.push({
      code,
      label,
      minAdults,
      maxAdults: maxAdults != null && Number.isFinite(maxAdults) ? maxAdults : null,
      priceIdr,
    });
  }

  const all = await getSheetValues(PACKAGE_PRICE_TIERS_TAB);
  const headers =
    all.length > 0
      ? all[0].map((h) => String(h).trim())
      : [...PACKAGE_PRICE_TIER_HEADERS];
  const headersLower = headers.map((h) => h.toLowerCase());
  for (const column of PACKAGE_PRICE_TIER_HEADERS) {
    if (!headersLower.includes(column)) {
      headers.push(column);
      headersLower.push(column);
    }
  }
  const slugIdx = headersLower.indexOf("package_slug");

  const kept: string[][] = [headers];
  for (let i = 1; i < all.length; i++) {
    const row = [...all[i]];
    while (row.length < headers.length) row.push("");
    if (slugIdx >= 0 && String(row[slugIdx] ?? "").trim() === slug) continue;
    kept.push(row);
  }

  const newRows = tierRowsFromAdmin(slug, adult, childFlatIdr, extras);
  for (const row of newRows) {
    const padded = [...row];
    while (padded.length < headers.length) padded.push("");
    kept.push(padded);
  }

  await writeTabRows(PACKAGE_PRICE_TIERS_TAB, kept);
  revalidatePath("/", "layout");
  revalidatePath("/journeys");
  revalidatePath("/admin/pricing");

  return Response.json(
    {
      ok: true,
      adult: Object.fromEntries(
        Object.entries(adult).map(([k, v]) => [k, formatIdrInput(v)]),
      ),
      child_flat_idr: formatIdrInput(childFlatIdr),
    },
    { headers: NO_STORE },
  );
}