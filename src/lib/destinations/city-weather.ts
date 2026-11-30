import "server-only";

export type DailyRainOutlook = {
  date: string;
  precipitationProbabilityMax: number;
  precipitationSumMm: number;
  weatherCode: number;
};

export type CityWeatherSnapshot = {
  temperatureC: number;
  humidityPercent: number;
  precipitationMm: number;
  weatherCode: number;
  windKmh: number;
  daily: DailyRainOutlook[];
};

type OpenMeteoResponse = {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    precipitation_probability_max?: number[];
    precipitation_sum?: number[];
    weather_code?: number[];
  };
};

export async function fetchCityWeather(
  latitude: number,
  longitude: number,
  timezone: string,
): Promise<CityWeatherSnapshot | null> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone,
    current: "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
    daily: "weather_code,precipitation_probability_max,precipitation_sum",
    forecast_days: "4",
  });

  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
      next: { revalidate: 1800 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as OpenMeteoResponse;
    const c = data.current;
    if (!c?.temperature_2m && c?.temperature_2m !== 0) return null;

    const times = data.daily?.time ?? [];
    const daily: DailyRainOutlook[] = times.slice(0, 4).map((date, i) => ({
      date,
      precipitationProbabilityMax: data.daily?.precipitation_probability_max?.[i] ?? 0,
      precipitationSumMm: data.daily?.precipitation_sum?.[i] ?? 0,
      weatherCode: data.daily?.weather_code?.[i] ?? 0,
    }));

    return {
      temperatureC: c.temperature_2m ?? 0,
      humidityPercent: c.relative_humidity_2m ?? 0,
      precipitationMm: c.precipitation ?? 0,
      weatherCode: c.weather_code ?? 0,
      windKmh: c.wind_speed_10m ?? 0,
      daily,
    };
  } catch {
    return null;
  }
}

/** WMO weather codes — short labels for UI. */
export function weatherCodeLabel(code: number, locale: "en" | "id"): string {
  const en: Record<number, string> = {
    0: "Clear",
    1: "Mostly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Fog",
    51: "Drizzle",
    53: "Drizzle",
    55: "Drizzle",
    61: "Rain",
    63: "Rain",
    65: "Heavy rain",
    80: "Showers",
    81: "Showers",
    82: "Heavy showers",
    95: "Thunderstorm",
    96: "Storm & hail",
    99: "Storm & hail",
  };
  const id: Record<number, string> = {
    0: "Cerah",
    1: "Cerah berawan",
    2: "Berawan",
    3: "Mendung",
    45: "Berkabut",
    48: "Berkabut",
    51: "Gerimis",
    53: "Gerimis",
    55: "Gerimis",
    61: "Hujan",
    63: "Hujan",
    65: "Hujan lebat",
    80: "Hujan singkat",
    81: "Hujan singkat",
    82: "Hujan deras",
    95: "Badai petir",
    96: "Badai & hujan es",
    99: "Badai & hujan es",
  };
  const table = locale === "id" ? id : en;
  return table[code] ?? (locale === "id" ? "Berubah" : "Variable");
}

export function isRainLikely(snapshot: CityWeatherSnapshot): boolean {
  if (snapshot.precipitationMm > 0.2) return true;
  const today = snapshot.daily[0];
  if (!today) return false;
  return today.precipitationProbabilityMax >= 50 || today.precipitationSumMm >= 2;
}