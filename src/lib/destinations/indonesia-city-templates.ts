import type {
  CityTransportMode,
  CityTravelerInsight,
  CityWeatherSeasonTip,
  DestinationCityProfile,
} from "@/lib/destinations/city-profile-types";
import type { Locale } from "@/i18n/config";

export function indonesiaTransportModes(cityName: string): CityTransportMode[] {
  return [
    {
      title: "Grab / Gojek",
      body: `Ride-hailing bikes and cars—practical for short hops around ${cityName} and the metro.`,
    },
    {
      title: "Blue Bird taxi",
      body: "Metered taxis and premium fleets, widely available in major Indonesian cities.",
    },
    {
      title: "TransJakarta / local BRT",
      body: "Bus rapid corridors where available—useful for budget travel on main axes (varies by city).",
    },
    {
      title: "Commuter rail (KRL)",
      body: "Electric commuter trains on Java link suburbs to city centres—handy where lines serve your area.",
    },
    {
      title: "Private car & driver",
      body: "Door-to-door with Makutharama or car rental—best for families, rain, or tight schedules.",
    },
  ];
}

export function indonesiaTransportModesId(cityName: string): CityTransportMode[] {
  return [
    {
      title: "Grab / Gojek",
      body: `Ojek online dan mobil—praktis untuk perjalanan singkat di ${cityName} dan sekitarnya.`,
    },
    {
      title: "Blue Bird",
      body: "Taksi argo dan armada premium, mudah ditemukan di kota besar Indonesia.",
    },
    {
      title: "TransJakarta / BRT lokal",
      body: "Koridor bus cepat di kota-kota tertentu—hemat di jalur utama (sesuai ketersediaan).",
    },
    {
      title: "KRL Commuter",
      body: "Kereta listrik penumpang di Jawa menghubungkan pinggiran ke pusat kota.",
    },
    {
      title: "Mobil & sopir privat",
      body: "Door-to-door dengan Makutharama atau rental—ideal untuk keluarga atau cuaca hujan.",
    },
  ];
}

export function indonesiaWeatherSeasonTipsEn(): CityWeatherSeasonTip[] {
  return [
    {
      id: "dry",
      title: "Dry season (Jun–Sep)",
      body: "Hotter, sunnier days—plan outdoor sights for morning or late afternoon.",
      pack: ["Light breathable clothing", "Sunscreen & hat", "Water bottle", "Small umbrella"],
    },
    {
      id: "wet",
      title: "Rainy season (Oct–May)",
      body: "Afternoon downpours are common—allow buffer time and favour covered routes.",
      pack: ["Compact umbrella", "Quick-dry layers", "Waterproof phone pouch", "Slip-resistant shoes"],
    },
    {
      id: "year",
      title: "Any time",
      body: "Malls, mosques, and cultural sites may expect modest dress and calm etiquette.",
      pack: ["Modest layers", "Light cardigan for AC", "Cash (IDR)", "Hotel address in Indonesian"],
    },
  ];
}

export function indonesiaWeatherSeasonTipsId(): CityWeatherSeasonTip[] {
  return [
    {
      id: "dry",
      title: "Musim kemarau (Jun–Sep)",
      body: "Hari lebih panas—atur aktivitas luar di pagi atau sore.",
      pack: ["Pakaian tipis", "Sunscreen & topi", "Botol air", "Payung lipat"],
    },
    {
      id: "wet",
      title: "Musim hujan (Okt–Mei)",
      body: "Hujan sore sering turun—sisakan waktu cadangan.",
      pack: ["Payung kompak", "Lapisan cepat kering", "Kantong anti air", "Alas kaki anti selip"],
    },
    {
      id: "year",
      title: "Kapan saja",
      body: "Mall, masjid, dan situs budaya mengharapkan berpakaian sopan.",
      pack: ["Lapisan sopan", "Cardigan untuk AC", "Uang tunai", "Alamat hotel berbahasa Indonesia"],
    },
  ];
}

export function indonesiaTravelerInsightsEn(cityName: string): CityTravelerInsight[] {
  return [
    {
      title: "Rush hours",
      body: `Weekday peaks around 07:00–09:00 and 17:00–20:00 in ${cityName}—private tours help you use those hours wisely.`,
    },
    {
      title: "Friday midday",
      body: "Near large mosques, roads can slow around Friday prayers—guides adjust routes.",
    },
    {
      title: "Language",
      body: "Bahasa Indonesia is widely spoken; English is common in hotels and Makutharama tours.",
    },
    {
      title: "Tipping",
      body: "Not mandatory, but appreciated for excellent guiding and long driving days.",
    },
    {
      title: "Rain breaks",
      body: "Tropical showers often pass in 1–2 hours—itineraries can pause indoors then continue.",
    },
  ];
}

export function indonesiaTravelerInsightsId(cityName: string): CityTravelerInsight[] {
  return [
    {
      title: "Jam sibuk",
      body: `Puncak kerja 07.00–09.00 dan 17.00–20.00 di ${cityName}—tur privat memanfaatkan waktu lebih baik.`,
    },
    {
      title: "Jumat siang",
      body: "Dekat masjid besar, lalu lintas bisa melambat saat salat Jumat.",
    },
    {
      title: "Bahasa",
      body: "Bahasa Indonesia luas dipakai; Inggris umum di hotel dan tur Makutharama.",
    },
    {
      title: "Tip",
      body: "Tidak wajib, tetapi disukai untuk pemandu dan sopir yang luar biasa.",
    },
    {
      title: "Hujan singkat",
      body: "Hujan tropis sering reda dalam 1–2 jam—itinerari bisa jeda singkat lalu lanjut.",
    },
  ];
}

function displayCityName(profile: DestinationCityProfile): string {
  return profile.heroTitle.replace(/^(Explore|Jelajahi)\s+/i, "").trim() || profile.slug;
}

export function applyIndonesiaTemplates(
  profile: DestinationCityProfile,
  locale: Locale,
): DestinationCityProfile {
  const cityName = displayCityName(profile);
  if (locale === "id") {
    return {
      ...profile,
      transportModes: profile.transportModes.length ? profile.transportModes : indonesiaTransportModesId(cityName),
      weatherSeasonTips: profile.weatherSeasonTips?.length
        ? profile.weatherSeasonTips
        : indonesiaWeatherSeasonTipsId(),
      travelerInsights: profile.travelerInsights?.length
        ? profile.travelerInsights
        : indonesiaTravelerInsightsId(cityName),
    };
  }
  return {
    ...profile,
    transportModes: profile.transportModes.length ? profile.transportModes : indonesiaTransportModes(cityName),
    weatherSeasonTips: profile.weatherSeasonTips?.length
      ? profile.weatherSeasonTips
      : indonesiaWeatherSeasonTipsEn(),
    travelerInsights: profile.travelerInsights?.length
      ? profile.travelerInsights
      : indonesiaTravelerInsightsEn(cityName),
  };
}