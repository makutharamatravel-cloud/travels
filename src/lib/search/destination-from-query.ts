const DESTINATIONS: { keys: string[]; label: string }[] = [
  { keys: ["jakarta", "jk", "dki"], label: "Jakarta" },
  { keys: ["bandung"], label: "Bandung" },
  { keys: ["yogyakarta", "jogja", "yogya"], label: "Yogyakarta" },
  { keys: ["bromo"], label: "Bromo" },
  { keys: ["bali"], label: "Bali" },
];

/** Map a free-text query to a tour location filter when it clearly names a destination. */
export function destinationLocationFromQuery(raw: string): string | null {
  const lower = raw.trim().toLowerCase();
  if (!lower) return null;
  for (const { keys, label } of DESTINATIONS) {
    if (keys.some((key) => lower === key || lower.startsWith(`${key} `) || lower.includes(` ${key} `))) {
      return label;
    }
  }
  return null;
}