import "server-only";

import type { Locale } from "@/i18n/config";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { resolveDestinationImage } from "@/lib/destination-images";
import { mapPositionForSlug } from "@/lib/destinations/map-layout";
import type { HomeDestination } from "@/lib/destinations/types";
import { getSheetRows, isTruthy } from "@/lib/sheets/rows";

function destinationsFromDictionary(locale: Locale): HomeDestination[] {
  const { destinationCarousel } = getDictionary(locale);
  return destinationCarousel.items.map((item, index) => {
    const pos = mapPositionForSlug(item.slug);
    return {
      slug: item.slug,
      name: item.name,
      body: item.body,
      image: item.image,
      href: item.href,
      cta: item.cta,
      available: Boolean(item.live),
      active: true,
      mapX: pos.x,
      mapY: pos.y,
      sortOrder: index + 1,
    };
  });
}

function mapSheetRow(
  row: Record<string, string>,
  locale: Locale,
  fallback?: HomeDestination,
): HomeDestination | null {
  const slug = row.slug?.trim();
  if (!slug) return null;

  const pos = mapPositionForSlug(slug);
  const mapXRaw = Number.parseFloat(row.map_x || "");
  const mapYRaw = Number.parseFloat(row.map_y || "");

  return {
    slug,
    name:
      (locale === "id"
        ? row.title_id?.trim() || row.title_en?.trim()
        : row.title_en?.trim() || row.title_id?.trim()) ||
      fallback?.name ||
      slug,
    body:
      (locale === "id"
        ? row.description_id?.trim() || row.description_en?.trim()
        : row.description_en?.trim() || row.description_id?.trim()) ||
      fallback?.body ||
      "",
    image: resolveDestinationImage(row) ?? fallback?.image ?? "",
    href: row.href?.trim() || `/destination/${slug}`,
    cta: row.cta?.trim() || fallback?.cta || "View itinerary",
    available: row.available?.trim()
      ? isTruthy(row.available)
      : row.live?.trim()
        ? isTruthy(row.live)
        : (fallback?.available ?? false),
    active: row.active?.trim() ? isTruthy(row.active) : (fallback?.active ?? true),
    mapX: Number.isFinite(mapXRaw) ? mapXRaw : (fallback?.mapX ?? pos.x),
    mapY: Number.isFinite(mapYRaw) ? mapYRaw : (fallback?.mapY ?? pos.y),
    sortOrder: Number.parseInt(row.sort_order || "999", 10) || fallback?.sortOrder || 999,
  };
}

export async function getHomeDestinations(locale: Locale = defaultLocale): Promise<HomeDestination[]> {
  const defaults = destinationsFromDictionary(locale);
  const defaultBySlug = new Map(defaults.map((d) => [d.slug, d]));

  let rows: Record<string, string>[] = [];
  try {
    rows = await getSheetRows("destinations");
  } catch {
    rows = [];
  }

  if (rows.length === 0) {
    return defaults.filter((d) => d.active);
  }

  const merged = rows
    .map((row) => mapSheetRow(row, locale, defaultBySlug.get(row.slug ?? "")))
    .filter((d): d is HomeDestination => Boolean(d));

  for (const d of defaults) {
    if (!merged.some((m) => m.slug === d.slug)) {
      merged.push(d);
    }
  }

  return merged
    .filter((d) => d.active)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export async function getDestinationBySlug(
  slug: string,
  locale: Locale = defaultLocale,
): Promise<HomeDestination | null> {
  const list = await getHomeDestinations(locale);
  return list.find((d) => d.slug === slug) ?? null;
}

export async function getAdminDestinationRows(locale: Locale = defaultLocale): Promise<HomeDestination[]> {
  const defaults = destinationsFromDictionary(locale);
  const defaultBySlug = new Map(defaults.map((d) => [d.slug, d]));

  const rows = await getSheetRows("destinations");
  if (rows.length === 0) return defaults;

  const out: HomeDestination[] = [];
  for (const d of defaults) {
    const row = rows.find((r) => r.slug === d.slug);
    if (row) {
      const mapped = mapSheetRow(row, locale, d);
      if (mapped) out.push(mapped);
    } else {
      out.push(d);
    }
  }

  for (const row of rows) {
    if (!defaults.some((d) => d.slug === row.slug)) {
      const mapped = mapSheetRow(row, locale);
      if (mapped) out.push(mapped);
    }
  }

  return out.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}