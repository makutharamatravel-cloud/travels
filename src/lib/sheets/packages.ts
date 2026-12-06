import type { Locale } from "@/i18n/config";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { parsePriceDisplay } from "@/lib/booking/prices";
import { resolvePackageGallery } from "@/lib/package-images";
import { splitPipeList } from "@/lib/pipe-list";
import { hasTierPricing } from "@/lib/pricing/tier-prices";
import { getPackageTierMap } from "@/lib/sheets/package-price-tiers";
import { isSheetFlagOn } from "@/lib/sheets/sheet-flag";
import { getSheetRows, isTruthy } from "@/lib/sheets/rows";
import { localizePackagePage, type LocalizedPackagePage } from "@/lib/tours/package-page-content";

export type PackageBadge = "top_choice" | "featured" | null;

export type DurationBucket = "half" | "full" | "multi";

export type TourPackage = {
  slug: string;
  name: string;
  price: string;
  priceCompareAt: string | null;
  discountPercent: number | null;
  /** Tier code shown on public tour cards. Empty until an admin saves a choice. */
  cardPriceTier: string;
  rating: number;
  reviewCount: number;
  durationBucket: DurationBucket;
  durationLabel: string;
  location: string;
  dayType: "day_trip" | "multi_day";
  priceNote: string;
  description: string;
  features: string[];
  stops: LocalizedPackagePage["stops"];
  excludes: string[];
  faq: LocalizedPackagePage["faq"];
  popular: boolean;
  popularRank: number | null;
  badge: PackageBadge;
  cta: string;
  heroImageUrl: string | null;
  /** Card photo first. A single entry stays a still image; two or more become a carousel. */
  galleryImageUrls: string[];
};

function pickColumn(row: Record<string, string>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const v = row[key]?.trim();
    if (v) return v;
  }
  return undefined;
}

function parseDiscount(raw: string | undefined): number | null {
  if (!raw?.trim()) return null;
  const n = Number.parseInt(raw.replace(/%/g, ""), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseRating(raw: string | undefined): number {
  if (!raw?.trim()) return 4.9;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : 4.9;
}

function inferDurationBucket(
  row: Record<string, string>,
  slug: string,
  dayType: TourPackage["dayType"],
  name: string,
): DurationBucket {
  const raw = row.duration_bucket?.trim().toLowerCase();
  if (raw === "half" || raw === "short" || raw === "half_day") return "half";
  if (raw === "full" || raw === "long" || raw === "full_day") return "full";
  if (raw === "multi" || raw === "multi_day") return "multi";

  const s = slug.toLowerCase();
  if (s.includes("half-day") || s.includes("half_day") || s.includes("-half")) return "half";
  if (s.includes("full-day") || s.includes("full_day") || s.includes("-full")) return "full";

  const label = `${row.duration_label ?? ""} ${row.duration ?? ""}`.toLowerCase();
  const title = name.toLowerCase();
  if (/half|setengah|\b4\s*[–-]\s*5\b/.test(label) || /half|setengah/.test(title)) return "half";
  if (/full|seharian|\b7\s*[–-]\s*8\b|\b8\s*hour/.test(label) || /full|seharian|full.day/.test(title)) {
    return "full";
  }

  if (dayType === "multi_day" || /\d+\s*days?|\d+\s*hari/.test(label)) return "multi";
  return "half";
}

/** Fallback judul ID bila kolom `title_id` di Sheet kosong (slug stabil). */
const PACKAGE_TITLE_ID_BY_SLUG: Record<string, string> = {
  "jakarta-full-day": "Tur Jakarta Sehari Penuh",
  "jakarta-half-day": "Tur Jakarta Setengah Hari",
  "jakarta-half-day-lunch": "Tur Setengah Hari Jakarta + Makan Siang",
  "pancoran-trip": "Perjalanan Pancoran Jakarta",
};

function defaultDurationLabel(bucket: DurationBucket, locale: Locale): string {
  if (bucket === "full") return locale === "id" ? "7–8 jam" : "7–8 hours";
  if (bucket === "multi") return locale === "id" ? "Beberapa hari" : "Multi-day";
  return locale === "id" ? "4–5 jam" : "4–5 hours";
}

function isAdminDefaultDurationLabel(label: string): boolean {
  const n = label.trim().toLowerCase().replace(/\s+/g, " ");
  return (
    /^4[–-]5\s*hours?$/.test(n) ||
    /^5[–-]6\s*hours?$/.test(n) ||
    /^7[–-]8\s*hours?$/.test(n) ||
    /^4\s*hours?$/.test(n) ||
    n === "multi-day"
  );
}

function localizeDurationLabel(
  locale: Locale,
  row: Record<string, string>,
  bucket: DurationBucket,
): string {
  const idLabel = row.duration_label_id?.trim();
  const enLabel = row.duration_label?.trim() || row.duration?.trim();

  if (locale === "id") {
    if (idLabel) return idLabel;
    if (enLabel && !isAdminDefaultDurationLabel(enLabel)) {
      return enLabel.replace(/\bhours?\b/gi, "jam").replace(/\bHour\b/g, "Jam");
    }
    return defaultDurationLabel(bucket, locale);
  }

  return enLabel || defaultDurationLabel(bucket, locale);
}

function resolvePackageName(
  locale: Locale,
  row: Record<string, string>,
  slug: string,
): string {
  const titleEn = (row.title_en || row.name || "").trim();
  const titleId = (row.title_id || "").trim();

  if (locale === "id") {
    if (titleId) return titleId;
    let fromSlug = PACKAGE_TITLE_ID_BY_SLUG[slug];
    if (fromSlug && titleEn) {
      const suffix = titleEn.match(/\s(\d[\dA-Za-z-]*)\s*$/);
      if (suffix && !fromSlug.includes(suffix[1]!)) fromSlug = `${fromSlug} ${suffix[1]}`;
    }
    if (fromSlug) return fromSlug;
    return titleEn || "Paket tur";
  }

  return titleEn || titleId || "Tour package";
}

function localizePriceNote(note: string, locale: Locale): string {
  const trimmed = note.trim();
  if (locale !== "id" || !trimmed) return note;
  const key = trimmed.toLowerCase();
  if (key === "per guest") return "per tamu";
  if (key === "most popular") return "paling populer";
  return note;
}

function parseBadge(raw: string | undefined, popular: boolean): PackageBadge {
  const v = raw?.trim().toLowerCase();
  if (v === "top_choice" || v === "top") return "top_choice";
  if (v === "featured") return "featured";
  if (popular) return "top_choice";
  return null;
}

function mapRow(row: Record<string, string>, locale: Locale): TourPackage {
  const slug = row.slug || row.title_en?.toLowerCase().replace(/\s+/g, "-") || "package";
  const titleEn = (row.title_en || row.name || "").trim();
  const name = resolvePackageName(locale, row, slug);
  const description =
    locale === "id"
      ? row.description_id || row.description_en || row.description || ""
      : row.description_en || row.description || row.description_id || "";
  const featuresRaw =
    locale === "id" ? row.features_id || row.features || "" : row.features || row.features_id || "";
  const cta =
    locale === "id" ? (row.cta_id || "").trim() : (row.cta || row.cta_id || "").trim();

  const popular = isTruthy(row.popular);
  const rankRaw = row.popular_rank?.trim() || row.popular_home_rank?.trim();
  const popularRankParsed = rankRaw ? Number.parseInt(rankRaw, 10) : NaN;
  const popularRank = Number.isFinite(popularRankParsed) && popularRankParsed > 0 ? popularRankParsed : null;
  const dayTypeRaw = row.day_type?.toLowerCase();
  const dayType: TourPackage["dayType"] =
    dayTypeRaw === "multi_day" || dayTypeRaw === "multiday" ? "multi_day" : "day_trip";
  const durationBucket = inferDurationBucket(row, slug, dayType, titleEn || name);

  const price = pickColumn(row, "price_display", "price") || "";
  const priceCompareAt =
    pickColumn(row, "price_compare_at", "price_was", "compare_at", "price_compare") ?? null;
  let discountPercent = parseDiscount(
    pickColumn(row, "discount_percent", "discount", "discount_pct", "discount %"),
  );
  if (!discountPercent && priceCompareAt && price) {
    const was = parsePriceDisplay(priceCompareAt);
    const now = parsePriceDisplay(price);
    if (was > now && now > 0) {
      discountPercent = Math.round((1 - now / was) * 100);
    }
  }

  const defaultCta = locale === "id" ? "Pesan sekarang" : "Book now";
  const page = localizePackagePage(row, locale);
  const galleryImageUrls = resolvePackageGallery(row);

  return {
    slug,
    name,
    price,
    priceCompareAt,
    discountPercent,
    cardPriceTier: (row.card_price_tier ?? "").trim(),
    rating: parseRating(row.rating),
    reviewCount: Number.parseInt(row.review_count || "0", 10) || 0,
    durationBucket,
    durationLabel: localizeDurationLabel(locale, row, durationBucket),
    location: row.location?.trim() || "Jakarta",
    dayType,
    priceNote: localizePriceNote(row.price_note || "", locale),
    description,
    features: splitPipeList(featuresRaw),
    stops: page.stops,
    excludes: page.excludes,
    faq: page.faq,
    popular,
    popularRank,
    badge: parseBadge(row.badge, popular),
    cta: cta || defaultCta,
    galleryImageUrls,
    heroImageUrl: galleryImageUrls[0] ?? null,
  };
}

function fromContentFallback(locale: Locale): TourPackage[] {
  const { journeys } = getDictionary(locale);
  return journeys.packages.map((pkg, index) => {
    const slug = index === 0 ? "jakarta-half-day" : "jakarta-full-day";
    const isFull = index === 1;
    const durationBucket: DurationBucket = isFull ? "full" : "half";
    return {
      slug,
      name: pkg.name,
      price: pkg.price,
      priceCompareAt: isFull ? null : "$205",
      discountPercent: isFull ? null : 10,
      cardPriceTier: "",
      rating: isFull ? 4.9 : 4.8,
      reviewCount: isFull ? 128 : 86,
      durationBucket,
      durationLabel: defaultDurationLabel(durationBucket, locale),
      location: "Jakarta",
      dayType: "day_trip" as const,
      priceNote: pkg.priceNote,
      description: "",
      features: [...pkg.features],
      stops: [],
      excludes: [],
      faq: [],
      popular: pkg.popular,
      popularRank: index + 1,
      badge: isFull ? ("top_choice" as const) : ("featured" as const),
      cta: pkg.cta,
      heroImageUrl: index === 0 ? "/journeys/jakarta-half-day.jpg" : "/journeys/jakarta-full-day.jpg",
      galleryImageUrls: [index === 0 ? "/journeys/jakarta-half-day.jpg" : "/journeys/jakarta-full-day.jpg"],
    };
  });
}

export async function getPackages(locale: Locale = defaultLocale): Promise<TourPackage[]> {
  const [rows, tierMap] = await Promise.all([getSheetRows("packages"), getPackageTierMap()]);
  const fromSheet = rows
    .filter((row) => isSheetFlagOn(row.active, true))
    .map((row) => mapRow(row, locale))
    .filter((pkg) => pkg.name && (pkg.price.trim() || hasTierPricing(tierMap.get(pkg.slug))));

  return fromSheet.length > 0 ? fromSheet : fromContentFallback(locale);
}

export type PackageListFilters = {
  location?: string;
  duration?: string;
  q?: string;
  dayType?: "all" | "day_trip" | "multi_day";
  page: number;
  pageSize: number;
};

export function filterPackages(packages: TourPackage[], filters: PackageListFilters): TourPackage[] {
  let list = [...packages];
  const loc = filters.location?.trim().toLowerCase();
  if (loc) {
    list = list.filter((p) => p.location.toLowerCase().includes(loc));
  }
  const needle = filters.q?.trim().toLowerCase();
  if (needle) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.slug.toLowerCase().includes(needle) ||
        p.description.toLowerCase().includes(needle) ||
        p.location.toLowerCase().includes(needle),
    );
  }
  const duration = filters.duration?.trim().toLowerCase();
  if (duration === "half" || duration === "short") {
    list = list.filter((p) => p.durationBucket === "half");
  } else if (duration === "full" || duration === "long") {
    list = list.filter((p) => p.durationBucket === "full");
  }
  if (filters.dayType && filters.dayType !== "all") {
    list = list.filter((p) => p.dayType === filters.dayType);
  }
  return list;
}

export function paginatePackages<T>(items: T[], page: number, pageSize: number): { items: T[]; totalPages: number } {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), totalPages };
}

export async function getPackageBySlug(
  slug: string,
  locale: Locale = defaultLocale,
): Promise<TourPackage | null> {
  const packages = await getPackages(locale);
  return packages.find((pkg) => pkg.slug === slug) ?? null;
}

function sortPopularPackages(list: TourPackage[]): TourPackage[] {
  return [...list].sort((a, b) => {
    const ra = a.popularRank ?? 999;
    const rb = b.popularRank ?? 999;
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name);
  });
}

export async function getPopularPackages(
  locale: Locale = defaultLocale,
  limit = 3,
): Promise<TourPackage[]> {
  const all = await getPackages(locale);
  let list = all.filter((p) => p.popular);
  if (list.length === 0) list = all.slice(0, limit);
  return sortPopularPackages(list).slice(0, limit);
}