import type { DestinationCityProfile } from "@/lib/destinations/city-profile-types";
import type { Locale } from "@/i18n/config";
import { applyIndonesiaTemplates } from "@/lib/destinations/indonesia-city-templates";

const FALLBACK_HERO = "/destinations/destination.jpg";

export function createCityProfileSkeleton(
  slug: string,
  cityName: string,
  intro: string,
  heroImage: string,
  locale: Locale,
): DestinationCityProfile {
  const name = cityName.trim() || slug.charAt(0).toUpperCase() + slug.slice(1);
  const image = heroImage?.trim() && heroImage.toLowerCase() !== "none" ? heroImage.trim() : FALLBACK_HERO;

  const base: DestinationCityProfile = {
    slug,
    heroEyebrow:
      locale === "id" ? `Profil & panduan tur ${name}` : `${name} city profile & tour guide`,
    heroTitle: locale === "id" ? `Jelajahi ${name}` : `Explore ${name}`,
    heroIntro:
      intro.trim() ||
      (locale === "id"
        ? `Kenali ${name} dengan pemandu berlisensi dan kendaraan privat Makutharama.`
        : `Discover ${name} with licensed Makutharama guides and private transport.`),
    heroImage: image,
    ctaTours: locale === "id" ? `Tur di ${name}` : `Explore ${name} tours`,
    ctaInquire: locale === "id" ? "Tanya tur kustom" : "Inquire custom tour",
    trustBadges:
      locale === "id"
        ? ["Pemandu lokal berlisensi", "Kendaraan privat bersih", "Tur kurasi Makutharama"]
        : ["Licensed local guides", "Private clean vehicles", "Curated Makutharama tours"],
    toursTitle: locale === "id" ? "Paket tur" : "Tour packages",
    toursIntro:
      locale === "id"
        ? "Tur privat dan berbagi dengan pemandu berlisensi."
        : "Private and shared tours with licensed guides.",
    profileTitle: locale === "id" ? `${name} sekilas` : `${name} at a glance`,
    profileIntro:
      locale === "id"
        ? "Fakta penting untuk merencanakan perjalanan."
        : "Key facts to plan your trip.",
    facts: [],
    mapsQuery: `${name.replaceAll(" ", "+")}+Indonesia`,
    transportTitle: locale === "id" ? "Opsi transportasi" : "Transportation options",
    transportIntro:
      locale === "id"
        ? "Tambah mobil privat & sopir pada tur apa pun."
        : "Add a private car with driver on any tour.",
    transportModes: [],
    logisticsTitle: locale === "id" ? "Logistik perjalanan" : "Essential travel logistics",
    districtsTitle: locale === "id" ? "Wilayah / distrik" : "District list",
    districts: [],
    landmarksTitle: locale === "id" ? "Atraksi wajib" : "Must-visit attractions",
    landmarks: [],
    galleryTitle: locale === "id" ? "Sorotan kota" : "City highlights",
    gallery: [],
    testimonialsTitle: locale === "id" ? "Kisah pelancong" : "Guest stories",
    testimonials: [],
    exploreOthersTitle: locale === "id" ? "Destinasi lain" : "Explore other destinations",
    latitude: -6.2088,
    longitude: 106.8456,
    timezone: "Asia/Jakarta",
    weatherSeasonTips: [],
    travelerInsights: [],
  };

  return applyIndonesiaTemplates(base, locale);
}