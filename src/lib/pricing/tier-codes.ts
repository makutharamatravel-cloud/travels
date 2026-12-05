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

/**
 * Inclusive party-size window (adults + children). `max` empty means no upper bound.
 * `solo` is one adult alone. `solo_one_child` is exactly one adult and one child,
 * and that party is not counted as 2 pax.
 */
export const BUILTIN_ADULT_RANGES: Record<
  AdultTierCode,
  { min: number; max: number | null; when?: "with_child" | "no_child" }
> = {
  solo: { min: 1, max: 1, when: "no_child" },
  solo_one_child: { min: 1, max: 1, when: "with_child" },
  pax_2_4: { min: 2, max: 4 },
  pax_5_8: { min: 5, max: 8 },
  pax_9_14: { min: 9, max: 14 },
  pax_15_plus: { min: 15, max: null },
};

/** Built-in tier for a party. Group bands use adults + children. */
export function selectAdultTierCode(adults: number, children: number): AdultTierCode {
  const safeAdults = Math.max(0, Math.floor(adults));
  const safeChildren = Math.max(0, Math.floor(children));
  if (safeAdults <= 1 && safeChildren <= 0) return "solo";
  if (safeAdults === 1 && safeChildren === 1) return "solo_one_child";
  const pax = safeAdults + safeChildren;
  if (pax <= 4) return "pax_2_4";
  if (pax <= 8) return "pax_5_8";
  if (pax <= 14) return "pax_9_14";
  return "pax_15_plus";
}