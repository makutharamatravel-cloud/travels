/** Tour detail page — overview, itinerary, kalkulator (gaya Ekaputra). */
export function tourDetailHref(slug: string, query?: string): string {
  const base = `/journeys/${encodeURIComponent(slug)}`;
  const q = query?.replace(/^\?/, "").replace(/^&/, "");
  return q ? `${base}?${q}` : base;
}

/** Detail + scroll ke panel pemesanan (#book). */
export function tourBookingEntryHref(slug: string, query?: string): string {
  return `${tourDetailHref(slug, query)}#book`;
}

type TourBookingQueryInput = {
  packageSlug: string;
  date: string;
  guests: number;
  adults?: number;
  children?: number;
  transport?: "shared" | "vip";
  startTime?: string;
};

function tourBookingQueryString(input: TourBookingQueryInput): string {
  const params = new URLSearchParams({
    package: input.packageSlug,
    date: input.date,
    guests: String(input.guests),
  });
  if (input.adults != null && input.adults > 0) params.set("adults", String(input.adults));
  if (input.children != null && input.children > 0) params.set("children", String(input.children));
  if (input.transport === "vip") params.set("transport", "vip");
  if (input.startTime) params.set("time", input.startTime);
  return params.toString();
}

/** Ringkasan pemesanan (setelah cek ketersediaan) — gaya Ekaputra /booking/detail. */
export function tourBookingDetailHref(input: TourBookingQueryInput): string {
  return `/booking/detail?${tourBookingQueryString(input)}`;
}

/** Form tamu + pembayaran. */
export function tourCheckoutHref(input: TourBookingQueryInput): string {
  return `/book?${tourBookingQueryString(input)}`;
}

/** Kembali ke kalkulator di halaman tur. */
export function tourBookingEditHref(slug: string, input: TourBookingQueryInput): string {
  return `${tourDetailHref(slug, tourBookingQueryString(input))}#book`;
}