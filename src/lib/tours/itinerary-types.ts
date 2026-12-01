export type TourItineraryStop = {
  title: string;
  body: string;
  lat?: number;
  lng?: number;
  /** Google Maps search query when coordinates are unavailable */
  mapQuery?: string;
};

export type TourGuestReview = {
  id?: string;
  author: string;
  dateLabel: string;
  rating: number;
  body: string;
  verified?: boolean;
};

/** Search string for the embedded map (place names resolve more reliably than raw coords). */
export function stopMapEmbedQuery(stop: TourItineraryStop, tourLocation: string): string {
  if (stop.mapQuery?.trim()) return stop.mapQuery.trim();
  if (stop.lat != null && stop.lng != null) {
    return `${stop.title}, ${tourLocation}, DKI Jakarta, Indonesia`;
  }
  return `${stop.title}, ${tourLocation}, Indonesia`;
}

/** Search string for “Open in Google Maps” (coordinates when available). */
export function stopMapOpenQuery(stop: TourItineraryStop, tourLocation: string): string {
  if (stop.mapQuery?.trim()) return stop.mapQuery.trim();
  if (stop.lat != null && stop.lng != null) return `${stop.lat},${stop.lng}`;
  return `${stop.title}, ${tourLocation}, Indonesia`;
}

/** @deprecated Use stopMapEmbedQuery / stopMapOpenQuery */
export function stopMapQuery(stop: TourItineraryStop, tourLocation: string): string {
  return stopMapOpenQuery(stop, tourLocation);
}

export function googleEmbedSrc(query: string, zoom = 15): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&hl=id&z=${zoom}&output=embed`;
}

export function googleMapsPlaceUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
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