import "server-only";

import type { Locale } from "@/i18n/config";
import type { DestinationCityProfile } from "@/lib/destinations/city-profile-types";
import { defaultCityProfile } from "@/lib/destinations/default-profiles";
import { createCityProfileSkeleton } from "@/lib/destinations/profile-skeleton";
import { findLocalDestinationHeroVideo } from "@/lib/destination-hero-media";
import { getSheetRows } from "@/lib/sheets/rows";

function resolveHeroVideoFromRow(
  slug: string,
  row: Record<string, string>,
  base: DestinationCityProfile,
): string | undefined {
  const raw = row.hero_video_url?.trim();
  if (raw) {
    if (raw.toLowerCase() === "none") return undefined;
    return raw;
  }
  const local = findLocalDestinationHeroVideo(slug);
  return local?.publicPath ?? base.heroVideoUrl;
}

function mergeProfile(
  base: DestinationCityProfile,
  override: Partial<DestinationCityProfile>,
): DestinationCityProfile {
  return {
    ...base,
    ...override,
    facts: override.facts ?? base.facts,
    transportModes: override.transportModes ?? base.transportModes,
    districts: override.districts ?? base.districts,
    landmarks: override.landmarks ?? base.landmarks,
    gallery: override.gallery ?? base.gallery,
    testimonials: override.testimonials ?? base.testimonials,
    trustBadges: override.trustBadges ?? base.trustBadges,
    weatherSeasonTips: override.weatherSeasonTips ?? base.weatherSeasonTips,
    travelerInsights: override.travelerInsights ?? base.travelerInsights,
    timezone: override.timezone ?? base.timezone,
  };
}

export async function getCityProfile(
  slug: string,
  locale: Locale,
): Promise<DestinationCityProfile | null> {
  try {
    const rows = await getSheetRows("destinations");
    const row = rows.find((r) => r.slug?.trim() === slug);

    const nameEn = row?.title_en?.trim() || slug;
    const nameId = row?.title_id?.trim() || nameEn;
    const introEn = row?.description_en?.trim() || "";
    const introId = row?.description_id?.trim() || introEn;
    const heroImage = row?.image_url?.trim() || "";

    const base =
      defaultCityProfile(slug, locale) ??
      createCityProfileSkeleton(
        slug,
        locale === "id" ? nameId : nameEn,
        locale === "id" ? introId : introEn,
        heroImage,
        locale,
      );

    if (!row) return defaultCityProfile(slug, locale) ?? null;

    const preferred = (locale === "id" ? row.profile_json_id : row.profile_json_en)?.trim();
    const raw =
      preferred ||
      row.profile_json_en?.trim() ||
      row.profile_json_id?.trim() ||
      row.profile_json?.trim();
    const sheetHeroVideo = resolveHeroVideoFromRow(slug, row, base);
    const sheetHeroPoster = row.hero_video_poster?.trim() || undefined;

    if (!raw) {
      const heroTitle = (locale === "id" ? row.title_id : row.title_en) || row.title_en;
      const heroIntro = (locale === "id" ? row.description_id : row.description_en) || row.description_en;
      const sheetMerge: Partial<DestinationCityProfile> = {
        heroVideoUrl: sheetHeroVideo,
        heroVideoPoster: sheetHeroPoster ?? base.heroVideoPoster,
        heroImage: row.image_url?.trim() || base.heroImage,
      };
      if (heroTitle || heroIntro) {
        return mergeProfile(base, {
          ...sheetMerge,
          heroTitle: heroTitle || base.heroTitle,
          heroIntro: heroIntro || base.heroIntro,
        });
      }
      if (sheetHeroVideo || sheetHeroPoster || row.image_url?.trim()) {
        return mergeProfile(base, sheetMerge);
      }
      return base;
    }

    const parsed = JSON.parse(raw) as Partial<DestinationCityProfile>;
    return mergeProfile(base, {
      ...parsed,
      heroVideoUrl: parsed.heroVideoUrl ?? sheetHeroVideo,
      heroVideoPoster: parsed.heroVideoPoster ?? sheetHeroPoster,
    });
  } catch {
    const fallback = defaultCityProfile(slug, locale);
    return fallback;
  }
}