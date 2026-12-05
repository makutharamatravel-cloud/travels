import "server-only";

import { parseIdrAmount } from "@/lib/pricing/parse-idr";
import type { AdultTierCode } from "@/lib/pricing/tier-codes";
import { ADULT_TIER_CODES } from "@/lib/pricing/tier-codes";
import type { ExtraAdultTier, PackageTierTable } from "@/lib/pricing/tier-prices";
import { getSheetRows } from "@/lib/sheets/rows";

const TAB = "package_price_tiers";

function normTier(raw: string): AdultTierCode | null {
  const v = raw.trim().toLowerCase().replace(/\s+/g, "_");
  const map: Record<string, AdultTierCode> = {
    solo: "solo",
    "1_pax": "solo",
    solo_one_child: "solo_one_child",
    "1_pax_1_child": "solo_one_child",
    "1_pax_+_1_child": "solo_one_child",
    pax_2_4: "pax_2_4",
    "2_4": "pax_2_4",
    "2-4": "pax_2_4",
    pax_5_8: "pax_5_8",
    "5_8": "pax_5_8",
    pax_9_14: "pax_9_14",
    "9_14": "pax_9_14",
    pax_15_plus: "pax_15_plus",
    "15_plus": "pax_15_plus",
    ">14": "pax_15_plus",
    flat: "solo",
  };
  return map[v] ?? (ADULT_TIER_CODES.includes(v as AdultTierCode) ? (v as AdultTierCode) : null);
}

function emptyTable(): PackageTierTable {
  return { adult: {}, childFlatIdr: 0, extras: [] };
}

function readOptional(row: Record<string, string>, key: string): string {
  return (row[key] ?? "").trim();
}

export async function getPackageTierMap(): Promise<Map<string, PackageTierTable>> {
  const rows = await getSheetRows(TAB);
  const map = new Map<string, PackageTierTable>();

  for (const row of rows) {
    const slug = row.package_slug?.trim();
    if (!slug) continue;
    const guestType = row.guest_type?.trim().toLowerCase();
    const price = parseIdrAmount(row.price_idr);
    if (price <= 0) continue;

    let table = map.get(slug) ?? emptyTable();
    if (guestType === "child") {
      table = { ...table, childFlatIdr: price };
    } else {
      const tier = normTier(row.tier ?? "solo");
      if (tier) {
        table = { ...table, adult: { ...table.adult, [tier]: price } };
      } else {
        const code = (row.tier ?? "").trim();
        const minAdults = Number.parseInt(readOptional(row, "min_pax"), 10);
        const maxRaw = readOptional(row, "max_pax");
        const maxAdults = maxRaw ? Number.parseInt(maxRaw, 10) : null;
        if (code && Number.isFinite(minAdults) && minAdults >= 1) {
          const extra: ExtraAdultTier = {
            code,
            label: readOptional(row, "label") || code,
            minAdults,
            maxAdults: maxAdults != null && Number.isFinite(maxAdults) ? maxAdults : null,
            priceIdr: price,
          };
          table = { ...table, extras: [...table.extras, extra] };
        }
      }
    }
    map.set(slug, table);
  }

  return map;
}

export async function getPackageTierTable(slug: string): Promise<PackageTierTable | null> {
  const map = await getPackageTierMap();
  return map.get(slug) ?? null;
}

export const PACKAGE_PRICE_TIERS_TAB = TAB;
export const PACKAGE_PRICE_TIER_HEADERS = [
  "package_slug",
  "guest_type",
  "tier",
  "price_idr",
  "label",
  "min_pax",
  "max_pax",
] as const;

/** Serialize admin grid → sheet rows. */
export function tierRowsFromAdmin(
  slug: string,
  adult: Partial<Record<AdultTierCode, number>>,
  childFlatIdr: number,
  extras: ExtraAdultTier[] = [],
): string[][] {
  const out: string[][] = [];
  for (const code of ADULT_TIER_CODES) {
    const price = adult[code];
    if (price && price > 0) {
      out.push([slug, "adult", code, String(Math.round(price)), "", "", ""]);
    }
  }
  for (const extra of extras) {
    if (extra.priceIdr <= 0 || extra.minAdults < 1) continue;
    out.push([
      slug,
      "adult",
      extra.code,
      String(Math.round(extra.priceIdr)),
      extra.label,
      String(extra.minAdults),
      extra.maxAdults == null ? "" : String(extra.maxAdults),
    ]);
  }
  if (childFlatIdr > 0) {
    out.push([slug, "child", "flat", String(Math.round(childFlatIdr)), "", "", ""]);
  }
  return out;
}