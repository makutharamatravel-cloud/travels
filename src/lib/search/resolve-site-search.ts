import { destinationLocationFromQuery } from "@/lib/search/destination-from-query";

/** Pick a destination path from a global header search query (tours by default). */
export function resolveSiteSearchHref(raw: string): string {
  const q = raw.trim();
  if (!q) return "/journeys";

  const lower = q.toLowerCase();

  const carHints =
    /\b(car|rental|rent|vehicle|mobil|sewa|rental\s*mobil|car\s*rental|vip)\b/.test(lower) ||
    lower === "rental";
  if (carHints) {
    return `/car-rental?q=${encodeURIComponent(q)}`;
  }

  if (/\bwayang\b/.test(lower) && !/\b(blog|article|artikel|inspiration|inspirasi|tips|guide)\b/.test(lower)) {
    return "/wayang";
  }

  const inspirationHints =
    /\b(blog|article|artikel|inspiration|inspirasi|journal|heritage|cerita|tips|guide)\b/.test(
      lower,
    );
  if (inspirationHints) {
    return `/inspiration?q=${encodeURIComponent(q)}`;
  }

  const location = destinationLocationFromQuery(q);
  if (location) {
    return `/journeys?location=${encodeURIComponent(location)}`;
  }
  return `/journeys?q=${encodeURIComponent(q)}`;
}