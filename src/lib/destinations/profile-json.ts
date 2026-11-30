import type { DestinationCityProfile } from "@/lib/destinations/city-profile-types";

export function mergeProfileForEditor(
  base: DestinationCityProfile,
  override: Partial<DestinationCityProfile> | null,
): DestinationCityProfile {
  if (!override) return base;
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

export function parseProfileJson(raw: string | undefined): Partial<DestinationCityProfile> | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as Partial<DestinationCityProfile>;
  } catch {
    return null;
  }
}

export function stringifyProfileJson(profile: Partial<DestinationCityProfile>): string {
  return JSON.stringify(profile, null, 2);
}