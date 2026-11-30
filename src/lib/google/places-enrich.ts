import "server-only";

import type {
  CityGalleryItem,
  CityLandmark,
  CityProfileFact,
  DestinationCityProfile,
} from "@/lib/destinations/city-profile-types";
import type { Locale } from "@/i18n/config";
import { applyIndonesiaTemplates } from "@/lib/destinations/indonesia-city-templates";
import { createCityProfileSkeleton } from "@/lib/destinations/profile-skeleton";

type PlacesTextResult = {
  places?: {
    id?: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    location?: { latitude?: number; longitude?: number };
    rating?: number;
    userRatingCount?: number;
    editorialSummary?: { text?: string };
    photos?: { name?: string }[];
    types?: string[];
  }[];
};

function mapsApiKey(): string | null {
  const key = process.env.GOOGLE_MAPS_API_KEY?.trim();
  return key || null;
}

function photoUrl(photoName: string, key: string): string {
  return `https://places.googleapis.com/v1/${photoName}/media?maxHeightPx=900&key=${encodeURIComponent(key)}`;
}

async function placesTextSearch(query: string, fieldMask: string): Promise<PlacesTextResult> {
  const key = mapsApiKey();
  if (!key) return {};

  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": fieldMask,
    },
    body: JSON.stringify({ textQuery: query, languageCode: "en" }),
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Places search failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return (await res.json()) as PlacesTextResult;
}

async function fetchTimezone(lat: number, lon: number): Promise<string | undefined> {
  const key = mapsApiKey();
  if (!key) return undefined;
  const ts = Math.floor(Date.now() / 1000);
  const url = `https://maps.googleapis.com/maps/api/timezone/json?location=${lat},${lon}&timestamp=${ts}&key=${encodeURIComponent(key)}`;
  const res = await fetch(url, { next: { revalidate: 86400 } });
  if (!res.ok) return undefined;
  const data = (await res.json()) as { timeZoneId?: string; status?: string };
  if (data.status === "OK" && data.timeZoneId) return data.timeZoneId;
  return undefined;
}

function coordFact(lat: number, lon: number): CityProfileFact {
  const latHem = lat < 0 ? "S" : "N";
  const lonHem = lon < 0 ? "W" : "E";
  return {
    label: "Coordinates",
    value: `${Math.abs(lat).toFixed(4)}° ${latHem} · ${Math.abs(lon).toFixed(4)}° ${lonHem}`,
  };
}

export type EnrichDestinationInput = {
  slug: string;
  cityName: string;
  intro?: string;
  heroImage?: string;
  locale: Locale;
};

export type EnrichDestinationResult = {
  profile: DestinationCityProfile;
  warnings: string[];
  googleUsed: boolean;
};

/** Pull coordinates, timezone, landmarks, and gallery cues from Google Places (when API key is set). */
export async function enrichDestinationFromGoogle(
  input: EnrichDestinationInput,
): Promise<EnrichDestinationResult> {
  const warnings: string[] = [];
  const key = mapsApiKey();
  if (!key) {
    warnings.push("GOOGLE_MAPS_API_KEY belum di .env — hanya template Indonesia + teks admin yang diisi.");
    const profile = createCityProfileSkeleton(
      input.slug,
      input.cityName,
      input.intro ?? "",
      input.heroImage ?? "",
      input.locale,
    );
    return { profile, warnings, googleUsed: false };
  }

  let base = createCityProfileSkeleton(
    input.slug,
    input.cityName,
    input.intro ?? "",
    input.heroImage ?? "",
    input.locale,
  );

  const cityQuery = `${input.cityName.trim()} Indonesia`;
  const cityMask =
    "places.id,places.displayName,places.formattedAddress,places.location,places.types,places.photos";

  try {
    const citySearch = await placesTextSearch(cityQuery, cityMask);
    const city = citySearch.places?.[0];
    if (!city?.location?.latitude || !city.location.longitude) {
      warnings.push("Koordinat kota tidak ditemukan di Google — pakai default Jawa.");
    } else {
      const lat = city.location.latitude;
      const lon = city.location.longitude;
      base.latitude = lat;
      base.longitude = lon;
      base.mapsQuery = city.formattedAddress?.replaceAll(" ", "+") ?? base.mapsQuery;

      const tz = await fetchTimezone(lat, lon);
      if (tz) base.timezone = tz;

      const facts: CityProfileFact[] = [coordFact(lat, lon)];
      if (city.formattedAddress) {
        facts.push({ label: "Address", value: city.formattedAddress });
      }
      base.facts = [...facts, ...base.facts].slice(0, 6);
    }
  } catch (e) {
    warnings.push(e instanceof Error ? e.message : "Gagal geocode kota.");
  }

  const attractionMask =
    "places.id,places.displayName,places.location,places.rating,places.userRatingCount,places.editorialSummary,places.photos,places.formattedAddress";

  try {
    const attrSearch = await placesTextSearch(
      `top tourist attractions in ${input.cityName} Indonesia`,
      attractionMask,
    );
    const places = (attrSearch.places ?? []).slice(0, 8);
    const landmarks: CityLandmark[] = [];
    const gallery: CityGalleryItem[] = [];

    places.forEach((p, index) => {
      const title = p.displayName?.text?.trim();
      if (!title) return;
      const rank = index + 1;
      const body =
        p.editorialSummary?.text?.trim() ||
        (input.locale === "id"
          ? `${title} — sorotan populer di ${input.cityName}.`
          : `${title} — a popular highlight in ${input.cityName}.`);
      const mapsQuery = p.formattedAddress?.replaceAll(" ", "+") ?? `${title}+${input.cityName}`;
      landmarks.push({
        rank,
        title,
        rating: p.rating,
        body,
        mapsQuery,
      });

      const photoName = p.photos?.[0]?.name;
      if (photoName) {
        gallery.push({
          title,
          image: photoUrl(photoName, key),
        });
      }
    });

    if (landmarks.length) base.landmarks = landmarks;
    else warnings.push("Landmark Google kosong — isi manual di admin.");
    if (gallery.length) {
      base.gallery = gallery;
      if (!input.heroImage?.trim()) {
        base.heroImage = gallery[0]!.image;
      }
    }
  } catch (e) {
    warnings.push(e instanceof Error ? e.message : "Gagal ambil atraksi dari Google.");
  }

  base = applyIndonesiaTemplates(base, input.locale);

  warnings.push(
    "Cuaca & jam di situs sudah live (Open-Meteo + timezone). Transport, tips musim, dan testimoni dari template — edit di admin.",
  );

  return { profile: base, warnings, googleUsed: true };
}