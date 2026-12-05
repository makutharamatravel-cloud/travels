/** Adult per-guest IDR tiers (stored in `package_price_tiers`). */
export const ADULT_TIER_CODES = [
  "solo",
  "solo_one_child",
  "pax_2_4",
  "pax_5_8",
  "pax_9_14",
  "pax_15_plus",
] as const;

export type AdultTierCode = (typeof ADULT_TIER_CODES)[number];

export const ADULT_TIER_LABELS: Record<AdultTierCode, string> = {
  solo: "1 pax",
  solo_one_child: "1 pax + child",
  pax_2_4: "2–4 pax",
  pax_5_8: "5–8 pax",
  pax_9_14: "9–14 pax",
  pax_15_plus: "15+ pax",
};

export function selectAdultTierCode(adults: number, children: number): AdultTierCode {
  if (adults < 1) return "solo";
  if (adults === 1 && children >= 1) return "solo_one_child";
  if (adults === 1) return "solo";
  if (adults <= 4) return "pax_2_4";
  if (adults <= 8) return "pax_5_8";
  if (adults <= 14) return "pax_9_14";
  return "pax_15_plus";
}