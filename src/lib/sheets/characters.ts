import type { Locale } from "@/i18n/config";
import { defaultLocale } from "@/i18n/config";
import { normalizeImageUrl } from "@/lib/image-url";
import { getSheetRows } from "@/lib/sheets/rows";
import { localWayangImagePath } from "@/lib/wayang-local";

export type WayangCharacter = {
  slug: string;
  nama: string;
  symbol: string;
  description: string;
  imageUrl: string | null;
  sortOrder: number;
};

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
          ? row.description_id || row.description_en || row.description || ""
          : row.description_en || row.description || "",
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
        ? row.description_id || row.description_en || row.description || ""
        : row.description_en || row.description || "",
    imageUrl,
    sortOrder: Number.parseInt(sortRaw, 10) || 999,
  };
}

export async function getCharacters(locale: Locale = defaultLocale): Promise<WayangCharacter[]> {
  const rows = await getSheetRows("characters");

  return rows
    .filter((row) => row.active?.toLowerCase() !== "false")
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