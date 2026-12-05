import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import {
  fetchCityWeather,
  isRainLikely,
  weatherCodeLabel,
  type CityWeatherSnapshot,
} from "@/lib/destinations/city-weather";
import type { DestinationCityProfile } from "@/lib/destinations/city-profile-types";
import type { Dictionary } from "@/i18n/messages/en";
import { PopularToursBackdrop } from "@/components/decor/PopularToursBackdrop";
import {
  SeasonTipGlyph,
  StatGlyph,
  TravelerInsightGlyph,
  travelerInsightGlyphId,
  WeatherConditionGlyph,
} from "@/components/destinations/DestinationGlyphs";
import { DestinationCityTimeConverter } from "@/components/destinations/DestinationCityTimeConverter";
import { SectionIntro } from "@/components/layout/SectionIntro";

type Ui = Dictionary["destinationCityUi"];

function formatAreasCount(template: string, n: number): string {
  return template.replaceAll("{n}", String(n));
}

function dayShort(dateIso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    weekday: "short",
    day: "numeric",
  }).format(new Date(`${dateIso}T12:00:00`));
}

export async function DestinationCityLocaleDesk({
  profile,
  ui,
  cityName,
  locale,
}: {
  profile: DestinationCityProfile;
  ui: Ui;
  cityName: string;
  locale: Locale;
}) {
  const tz = profile.timezone ?? "Asia/Jakarta";
  const weather = await fetchCityWeather(profile.latitude, profile.longitude, tz);
  const tips = (profile.weatherSeasonTips ?? []).filter((tip) => tip.title.trim() || tip.body.trim() || tip.pack.some((item) => item.trim()));
  const insights = (profile.travelerInsights ?? []).filter((item) => item.title.trim() || item.body.trim());

  return (
    <section className="laora-dest-section relative overflow-hidden border-t border-stone-200 bg-parchment">
      <PopularToursBackdrop />
      <div className="relative z-[1] mx-auto max-w-6xl">
        <SectionIntro
          eyebrow={ui.localeDeskEyebrow}
          title={ui.localeDeskTitle}
          titleScript={ui.localeDeskTitleScript}
          subtitle={ui.localeDeskIntro}
        />

        <div className="mt-10 grid gap-5 lg:grid-cols-12 lg:gap-6">
          <WeatherPanel weather={weather} ui={ui} locale={locale} cityName={cityName} className="lg:col-span-7" />
          <DestinationCityTimeConverter
            homeTimeZone={tz}
            homeCity={cityName}
            ui={ui}
            locale={locale === "id" ? "id-ID" : "en-GB"}
            className="lg:col-span-5"
          />
        </div>

        {tips.length > 0 ? (
          <div className="mt-10">
            <p className="laora-dest-kicker">{ui.seasonTipsTitle}</p>
            <ul className="mt-4 grid gap-4 md:grid-cols-3">
              {tips.map((tip) => (
                <li
                  key={tip.id}
                  className="laora-city-fact-card rounded-2xl border border-stone-200/90 bg-white/95 p-5"
                >
                  <div className="flex items-start gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-gold/10">
                      <SeasonTipGlyph id={tip.id} />
                    </span>
                    <div>
                      <p className="laora-dest-card-title">{tip.title}</p>
                      <p className="laora-dest-body mt-2">{tip.body}</p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-2 border-t border-stone-100 pt-4">
                    {tip.pack.filter((item) => item.trim()).map((item) => (
                      <li key={item} className="flex gap-2 laora-dest-body text-charcoal/80">
                        <span className="font-bold text-gold" aria-hidden>
                          ·
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {insights.length > 0 ? (
          <div className="mt-10">
            <p className="laora-dest-kicker">{ui.travelerInsightsTitle}</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {insights.map((item) => (
                <li
                  key={item.title}
                  className="flex gap-3 rounded-xl border border-stone-200/90 bg-white/90 p-4"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-stone-200/80 bg-parchment">
                    <TravelerInsightGlyph id={travelerInsightGlyphId(item.title)} />
                  </span>
                  <div>
                    <p className="laora-dest-card-title !text-lg">{item.title}</p>
                    <p className="laora-dest-body mt-1">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <DistrictsBlock profile={profile} ui={ui} cityName={cityName} />
      </div>
    </section>
  );
}

function RainBar({ percent }: { percent: number }) {
  return (
    <div className="laora-dest-rain-bar mt-2">
      <span style={{ width: `${Math.min(100, percent)}%` }} />
    </div>
  );
}

function WeatherPanel({
  weather,
  ui,
  locale,
  cityName,
  className = "",
}: {
  weather: CityWeatherSnapshot | null;
  ui: Ui;
  locale: Locale;
  cityName: string;
  className?: string;
}) {
  const rainLikely = weather ? isRainLikely(weather) : false;

  return (
    <article
      className={`overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_10px_36px_-20px_rgb(44_40_36/0.18)] ${className}`}
    >
      <div className="border-b border-stone-100 bg-gradient-to-br from-parchment/80 to-white p-6">
        <WeatherHeader
          weather={weather}
          ui={ui}
          locale={locale}
          cityName={cityName}
          rainLikely={rainLikely}
        />
      </div>

      {weather ? (
        <div className="p-6">
          <dl className="grid grid-cols-3 gap-3">
            <StatTile icon={<StatGlyph kind="humidity" />} value={`${weather.humidityPercent}%`} label={ui.weatherHumidity} />
            <StatTile icon={<StatGlyph kind="wind" />} value={String(Math.round(weather.windKmh))} label={ui.weatherWind} />
            <StatTile
              icon={<StatGlyph kind="rain" />}
              value={`${weather.daily[0]?.precipitationProbabilityMax ?? 0}%`}
              label={ui.weatherRainToday}
            />
          </dl>

          <p className="laora-dest-kicker mt-6">{ui.weatherRainOutlook}</p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {weather.daily.map((d) => (
              <li key={d.date} className="rounded-xl border border-stone-100 bg-parchment/50 px-3 py-3">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-sans text-sm font-semibold text-charcoal">{dayShort(d.date, locale)}</span>
                  <WeatherConditionGlyph code={d.weatherCode} className="h-8 w-8" />
                </div>
                <p className="mt-1 font-sans text-xs text-charcoal/55">{weatherCodeLabel(d.weatherCode, locale)}</p>
                <p className="laora-dest-stat mt-2 text-2xl">{d.precipitationProbabilityMax}%</p>
                <RainBar percent={d.precipitationProbabilityMax} />
              </li>
            ))}
          </ul>
          <p className="mt-4 font-sans text-xs text-charcoal/45">{ui.weatherSource}</p>
        </div>
      ) : null}
    </article>
  );
}

function StatTile({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return (
    <div className="rounded-xl border border-stone-100 bg-white px-3 py-3 text-center">
      <div className="flex justify-center">{icon}</div>
      <dd className="laora-dest-stat mt-2">{value}</dd>
      <dt className="laora-dest-kicker mt-1 !text-charcoal/55">{label}</dt>
    </div>
  );
}

function WeatherHeader({
  weather,
  ui,
  locale,
  cityName,
  rainLikely,
}: {
  weather: CityWeatherSnapshot | null;
  ui: Ui;
  locale: Locale;
  cityName: string;
  rainLikely: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
      {weather ? (
        <WeatherConditionGlyph code={weather.weatherCode} className="h-16 w-16 shrink-0 sm:h-[4.5rem] sm:w-[4.5rem]" />
      ) : (
        <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-stone-200 bg-parchment">
          <WeatherConditionGlyph code={3} className="h-10 w-10 opacity-40" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="laora-dest-kicker">
          {ui.weatherNow} · {cityName}
        </p>
        {weather ? (
          <>
            <p className="laora-dest-stat-hero mt-1">{Math.round(weather.temperatureC)}°</p>
            <p className="mt-2 font-display text-lg text-charcoal/85">{weatherCodeLabel(weather.weatherCode, locale)}</p>
          </>
        ) : (
          <p className="laora-dest-body mt-2">{ui.weatherLiveUnavailable}</p>
        )}
      </div>
      {weather ? (
        <div
          className={`max-w-xs rounded-xl border px-4 py-3 ${rainLikely ? "border-gold/35 bg-gold/10" : "border-stone-200 bg-parchment"}`}
        >
          <p className="laora-dest-body font-medium text-charcoal">{rainLikely ? ui.weatherRainLikely : ui.weatherRainDry}</p>
        </div>
      ) : null}
    </div>
  );
}

function DistrictsBlock({
  profile,
  ui,
  cityName,
}: {
  profile: DestinationCityProfile;
  ui: Ui;
  cityName: string;
}) {
  return (
    <div className="mt-10 border-t border-stone-200/80 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionIntro
          eyebrow={ui.districtsEyebrow}
          title={profile.districtsTitle}
          titleScript={ui.districtsTitleScript}
          bordered={false}
          className="!mt-0"
        />
        <p className="laora-dest-kicker rounded-full border border-gold/35 bg-gold/10 px-3 py-1 !text-charcoal">
          {formatAreasCount(ui.areasCount, profile.districts.filter((d) => d.trim()).length)}
        </p>
      </div>
      <ul className="mt-5 flex flex-wrap gap-2">
        {profile.districts.filter((d) => d.trim()).map((d, i) => (
          <li key={d}>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${d}, ${cityName}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 font-sans text-sm text-charcoal transition hover:border-gold/45"
            >
              <span className="laora-dest-kicker flex h-8 w-8 items-center justify-center rounded-md bg-gold/12 !text-gold">
                {i + 1}
              </span>
              {d}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
