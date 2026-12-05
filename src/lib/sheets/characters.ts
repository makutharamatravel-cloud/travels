import type { Locale } from "@/i18n/config";
import { defaultLocale } from "@/i18n/config";
import { normalizeImageUrl } from "@/lib/image-url";
import { isSheetFlagOn } from "@/lib/sheets/sheet-flag";
import { getSheetRows } from "@/lib/sheets/rows";
import { localWayangImagePath } from "@/lib/wayang-local";
import {
  isWayangDescriptionIdPlaceholder,
  wayangDescriptionIdForSlug,
} from "@/lib/wayang/character-descriptions-id";

export type WayangCharacter = {
  slug: string;
  nama: string;
  symbol: string;
  description: string;
  imageUrl: string | null;
  sortOrder: number;
};

function resolveDescriptionId(slug: string, row: Record<string, string>): string {
  const fromSheet = row.description_id?.trim() ?? "";
  if (!isWayangDescriptionIdPlaceholder(fromSheet)) return fromSheet;
  const fromCatalog = wayangDescriptionIdForSlug(slug);
  if (fromCatalog) return fromCatalog;
  return row.description_en || row.description || "";
}

function mapCharacter(row: Record<string, string>, locale: Locale): WayangCharacter | null {
  const nama = row.nama || row.name || "";
  if (!nama) return null;

  const slug =
    row.slug ||
    nama
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const sortRaw = row.sort_order || row.sort || "999";

  const rawImage = (row.image_url || row.image || "").trim();
  if (rawImage.toLowerCase() === "none") {
    return {
      slug,
      nama,
      symbol: row.symbol || "",
      description:
        locale === "id"
          ? resolveDescriptionId(slug, row)
          : row.description_en || row.description || row.description_id || "",
      imageUrl: null,
      sortOrder: Number.parseInt(sortRaw, 10) || 999,
    };
  }

  let imageUrl: string | null = null;
  if (rawImage.startsWith("/wayang/")) {
    imageUrl = rawImage;
  } else if (rawImage) {
    imageUrl = normalizeImageUrl(rawImage);
  } else {
    imageUrl = localWayangImagePath(slug);
  }

  return {
    slug,
    nama,
    symbol: row.symbol || "",
    description:
      locale === "id"
        ? resolveDescriptionId(slug, row)
        : row.description_en || row.description || row.description_id || "",
    imageUrl,
    sortOrder: Number.parseInt(sortRaw, 10) || 999,
  };
}

export async function getCharacters(locale: Locale = defaultLocale): Promise<WayangCharacter[]> {
  const rows = await getSheetRows("characters");

  return rows
    .filter((row) => isSheetFlagOn(row.active, true))
    .map((row) => mapCharacter(row, locale))
    .filter((c): c is WayangCharacter => c !== null)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.nama.localeCompare(b.nama));
}

export async function getCharacterBySlug(
  slug: string,
  locale: Locale = defaultLocale,
): Promise<WayangCharacter | null> {
  const characters = await getCharacters(locale);
  return characters.find((c) => c.slug === slug) ?? null;
}