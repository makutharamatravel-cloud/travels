import Image from "next/image";
import Link from "next/link";
import { PopularToursBackdrop } from "@/components/decor/PopularToursBackdrop";
import { CityFactGlyph } from "@/components/destinations/CityFactGlyph";
import { DestinationCityLocaleDesk } from "@/components/destinations/DestinationCityLocaleDesk";
import { DestinationCityTransportSection } from "@/components/destinations/DestinationCityTransportSection";
import { SectionIntro } from "@/components/layout/SectionIntro";
import type { Locale } from "@/i18n/config";
import type { CityLandmark, DestinationCityProfile } from "@/lib/destinations/city-profile-types";
import type { Dictionary } from "@/i18n/messages/en";

type CitySectionUi = Dictionary["destinationCityUi"];

function coordLine(lat: number, lon: number): string {
  const latHem = lat < 0 ? "S" : "N";
  const lonHem = lon < 0 ? "W" : "E";
  return `${Math.abs(lat).toFixed(4)}° ${latHem} · ${Math.abs(lon).toFixed(4)}° ${lonHem}`;
}

function landmarkPhoto(profile: DestinationCityProfile, landmark: CityLandmark): string {
  const own = landmark.image?.trim();
  if (own) return own;
  return profile.gallery[landmark.rank - 1]?.image?.trim() || profile.heroImage?.trim() || "";
}

export async function DestinationCityProfileSections({
  profile,
  ui,
  cityName,
  locale,
}: {
  profile: DestinationCityProfile;
  ui: CitySectionUi;
  cityName: string;
  locale: Locale;
}) {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(profile.mapsQuery)}`;

  return (
    <>
      <section className="laora-dest-section relative overflow-hidden border-t border-stone-200 bg-parchment">
        <PopularToursBackdrop />

        <div className="relative z-[1] mx-auto max-w-6xl">
          <SectionIntro
            eyebrow={ui.profileEyebrow}
            title={profile.profileTitle}
            titleScript={ui.profileTitleScript}
            subtitle={profile.profileIntro}
          />

          <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_minmax(0,260px)] lg:items-start">
            <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {profile.facts.filter((f) => f.label.trim() || f.value.trim()).map((f, i) => (
                <div
                  key={f.label}
                  className="laora-city-fact-card flex gap-3 rounded-xl border border-stone-200/90 bg-white/95 p-3.5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/20 bg-gold/10 text-gold">
                    <CityFactGlyph index={i} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <dt className="laora-dest-kicker">{f.label}</dt>
                    <dd className="mt-1 font-display text-lg font-semibold leading-snug text-charcoal sm:text-xl">{f.value}</dd>
                    {f.hint ? (
                      <dd className="laora-dest-body mt-1 line-clamp-2 !text-charcoal/55">{f.hint}</dd>
                    ) : null}
                  </div>
                </div>
              ))}
            </dl>

            <aside className="laora-city-map-frame overflow-hidden rounded-xl border border-stone-200/80 bg-charcoal lg:sticky lg:top-[calc(var(--site-header-offset)+0.75rem)]">
              <div className="relative h-24 w-full sm:h-28">
                <Image
                  src={profile.glanceImage?.trim() || profile.heroImage}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="260px"
                />
                <div className="laora-city-map-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/70 to-transparent" />
                <span className="laora-dest-kicker absolute left-2.5 top-2.5 rounded-md bg-charcoal/70 px-2 py-0.5 backdrop-blur-sm">
                  {cityName}
                </span>
              </div>
              <div className="space-y-2.5 border-t border-parchment/10 bg-charcoal p-3.5 text-parchment">
                <div>
                  <p className="laora-dest-kicker">{ui.mapPinLabel}</p>
                  <p className="laora-dest-body mt-1 font-mono !text-parchment/85">{coordLine(profile.latitude, profile.longitude)}</p>
                </div>
                <Link
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="laora-dest-cta laora-dest-cta--gold w-full rounded-lg"
                >
                  {ui.openInMaps} →
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <DestinationCityTransportSection
        title={profile.transportTitle}
        intro={profile.transportIntro}
        modes={profile.transportModes.filter((m) => m.title.trim() || m.body.trim())}
        heroImage={profile.transportImage?.trim() || profile.heroImage}
        ui={ui}
      />

      <DestinationCityLocaleDesk profile={profile} ui={ui} cityName={cityName} locale={locale} />

      <section className="laora-dest-section border-t border-stone-200 bg-parchment">
        <div className="mx-auto max-w-6xl">
          <SectionIntro
            eyebrow={ui.landmarksEyebrow}
            title={profile.landmarksTitle}
            titleScript={ui.landmarksTitleScript}
            bordered={false}
          />
          <ol className="mt-6 divide-y divide-stone-200/80 rounded-xl border border-stone-200/90 bg-white">
            {profile.landmarks
              .filter((l) => l.title.trim() || l.body.trim())
              .map((l) => {
              const image = landmarkPhoto(profile, l);
              return (
                <li key={l.title} className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                  <LandmarkThumb rank={l.rank} image={image} />
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h3 className="laora-dest-card-title">{l.title}</h3>
                      {l.rating ? (
                        <span className="font-sans text-xs font-semibold text-charcoal/55">★ {l.rating.toFixed(1)}</span>
                      ) : null}
                    </div>
                    <p className="laora-dest-body mt-1 line-clamp-2 sm:line-clamp-none">
                      {l.body}
                    </p>
                    {l.mapsQuery ? (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.mapsQuery)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="laora-dest-kicker mt-2 inline-block hover:text-charcoal"
                      >
                        {ui.viewOnMap} →
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </>
  );
}

function LandmarkThumb({ rank, image }: { rank: number; image: string }) {
  return (
    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-100 sm:h-[4.5rem] sm:w-28">
      {image ? <Image src={image} alt="" fill className="object-cover" sizes="112px" /> : null}
      <span className="laora-dest-kicker absolute left-1 top-1 flex h-6 w-6 items-center justify-center rounded bg-charcoal/85 !text-[0.625rem]">
        {rank}
      </span>
    </div>
  );
}