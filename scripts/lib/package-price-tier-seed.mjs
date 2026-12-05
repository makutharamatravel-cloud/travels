/** Default IDR tiers (operational spreadsheet). */
export const TIER_SEED_BY_SLUG = {
  "jakarta-half-day-lunch": {
    adult: {
      solo: 1_800_000,
      solo_one_child: 1_700_000,
      pax_2_4: 1_125_000,
      pax_5_8: 1_012_500,
      pax_9_14: 956_250,
      pax_15_plus: 900_000,
    },
    child: 350_000,
  },
  "jakarta-half-day": {
    adult: {
      solo: 1_600_000,
      solo_one_child: 1_500_000,
      pax_2_4: 1_000_000,
      pax_5_8: 900_000,
      pax_9_14: 850_000,
      pax_15_plus: 800_000,
    },
    child: 300_000,
  },
  "jakarta-full-day": {
    adult: {
      solo: 2_200_000,
      solo_one_child: 2_000_000,
      pax_2_4: 1_400_000,
      pax_5_8: 1_250_000,
      pax_9_14: 1_150_000,
      pax_15_plus: 1_100_000,
    },
    child: 450_000,
  },
  "pancoran-trip": {
    adult: {
      solo: 7_200_000,
      solo_one_child: 6_800_000,
      pax_2_4: 4_500_000,
      pax_5_8: 4_000_000,
      pax_9_14: 3_800_000,
      pax_15_plus: 3_600_000,
    },
    child: 1_500_000,
  },
};

export const PACKAGE_PRICE_TIER_HEADERS = ["package_slug", "guest_type", "tier", "price_idr"];

export function tierRowsForSlug(slug) {
  const data = TIER_SEED_BY_SLUG[slug];
  if (!data) return [];
  const rows = [];
  for (const [tier, price] of Object.entries(data.adult)) {
    rows.push([slug, "adult", tier, String(price)]);
  }
  if (data.child > 0) {
    rows.push([slug, "child", "flat", String(data.child)]);
  }
  return rows;
}

export function tierRowsFromSeed() {
  const rows = [PACKAGE_PRICE_TIER_HEADERS];
  for (const [slug, data] of Object.entries(TIER_SEED_BY_SLUG)) {
    for (const [tier, price] of Object.entries(data.adult)) {
      rows.push([slug, "adult", tier, String(price)]);
    }
    if (data.child > 0) {
      rows.push([slug, "child", "flat", String(data.child)]);
    }
  }
  return rows;
}