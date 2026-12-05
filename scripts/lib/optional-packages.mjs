/** Packages to upsert when missing from tab `packages`. */
export const OPTIONAL_PACKAGE_ROWS = [
  {
    slug: "jakarta-half-day-lunch",
    title_en: "Jakarta City Half-Day Tour with Lunch",
    title_id: "Tur Setengah Hari Jakarta + Makan Siang",
    price_display: "$113",
    price_compare_at: "$180",
    discount_percent: "37",
    duration_bucket: "half",
    duration_label: "5–6 hours incl. lunch",
    location: "Jakarta",
    day_type: "day_trip",
    badge: "",
    price_note: "per guest · lunch included",
    description_en:
      "The same half-day Jakarta route with a set local lunch stop — museums, Old Town atmosphere, then Makutharama Puppet Studio with wayang storytelling.",
    description_id:
      "Rute setengah hari Jakarta plus makan siang set lokal — museum, Kota Tua, lalu studio wayang Makutharama dengan cerita karakter.",
    features: "Private guide|Set lunch included|Studio visit|Museum stops",
    features_id: "Pemandu privat|Makan siang set|Kunjungan studio|Perhentian museum",
    popular: "FALSE",
    popular_rank: "",
    active: "TRUE",
    cta: "Book Now",
    cta_id: "Pesan",
    hero_image_url: "/journeys/jakarta-half-day.jpg",
    rating: "4.9",
    review_count: "24",
  },
];

export function packageRowToSheet(header, pkg) {
  const norm = (h) => String(h).trim().toLowerCase();
  return header.map((col) => {
    const key = norm(col);
    if (key === "slug") return pkg.slug;
    return pkg[key] ?? "";
  });
}