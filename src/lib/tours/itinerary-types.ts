export type TourItineraryStop = {
  title: string;
  body: string;
  lat?: number;
  lng?: number;
  /** Google Maps search query when coordinates are unavailable */
  mapQuery?: string;
};

export type TourGuestReview = {
  author: string;
  dateLabel: string;
  rating: number;
  body: string;
  verified?: boolean;
};

export function stopMapQuery(stop: TourItineraryStop, tourLocation: string): string {
  if (stop.lat != null && stop.lng != null) return `${stop.lat},${stop.lng}`;
  if (stop.mapQuery?.trim()) return stop.mapQuery.trim();
  return `${stop.title}, ${tourLocation}, Indonesia`;
}

export function googleEmbedSrc(query: string, zoom = 15): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&output=embed`;
}

export function pickInspirationSlugs(
  slug: string,
  location: string,
  explicit: readonly string[] | undefined,
): string[] {
  if (explicit && explicit.length > 0) return [...explicit];
  const loc = location.toLowerCase();
  if (loc.includes("jakarta") || slug.includes("jakarta")) {
    return ["wayang-first-timers", "kota-tua-walking", "monas-first-visit", "studio-visit-checklist"];
  }
  if (loc.includes("bandung") || slug.includes("bandung")) {
    return ["bandung-day-trip"];
  }
  return ["wayang-first-timers", "family-jakarta-tips", "studio-visit-checklist"];
}