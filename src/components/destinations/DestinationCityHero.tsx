import Link from "next/link";
import type { DestinationCityProfile } from "@/lib/destinations/city-profile-types";
import { getWhatsAppUrl } from "@/lib/site-contact";
import { DestinationCityHeroBackground } from "@/components/destinations/DestinationCityHeroBackground";
import { MapPinGlyph } from "@/components/destinations/DestinationGlyphs";

export function DestinationCityHero({
  profile,
  scrollHint,
}: {
  profile: DestinationCityProfile;
  scrollHint: string;
}) {
  const wa = getWhatsAppUrl(`Hello — I'd like to ask about a custom tour in ${profile.slug}.`);
  const poster = profile.heroVideoPoster?.trim() || profile.heroImage;

  return (
    <section className="laora-destination-city-hero relative isolate overflow-hidden border-b border-stone-800/50 bg-charcoal text-parchment">
      <div className="absolute inset-0">
        <DestinationCityHeroBackground
          image={profile.heroImage}
          poster={poster}
          videoUrl={profile.heroVideoUrl}
        />
      </div>
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-charcoal to-transparent"
        aria-hidden
      />
      <div className="relative mx-auto flex min-h-[min(70vh,620px)] max-w-6xl flex-col justify-end px-6 pb-12 pt-24 lg:px-8 lg:pb-14 lg:pt-28">
        <p className="laora-hero-text-shadow laora-dest-hero-kicker">
          <MapPinGlyph className="h-4 w-4 shrink-0" />
          {profile.heroEyebrow}
        </p>
        <h1 className="laora-hero-text-shadow font-display mt-4 max-w-3xl text-3xl leading-[1.1] sm:text-4xl lg:text-5xl">
          {profile.heroTitle}
        </h1>
        <div className="mt-5 h-px w-16 bg-gradient-to-r from-gold/90 to-gold/20" aria-hidden />
        <p className="laora-hero-text-shadow laora-dest-body mt-6 max-w-xl !text-base !text-parchment/90 sm:!text-lg">
          {profile.heroIntro}
        </p>
        <div className="mt-7 flex flex-wrap gap-2">
          <Link
            href="#city-tours"
            className="laora-dest-cta laora-dest-cta--gold laora-hero-text-shadow shadow-[0_8px_32px_rgb(0_0_0/0.35)]"
          >
            {profile.ctaTours} →
          </Link>
          <Link
            href={wa}
            className="laora-dest-cta laora-hero-text-shadow border border-parchment/45 bg-charcoal/30 text-parchment backdrop-blur-md hover:border-parchment/70 hover:bg-charcoal/45"
          >
            {profile.ctaInquire}
          </Link>
        </div>
        <ul className="laora-hero-text-shadow mt-8 flex flex-wrap gap-1.5">
          {profile.trustBadges.map((b) => (
            <li
              key={b}
              className="laora-dest-body inline-flex items-center gap-2 rounded-full border border-parchment/25 bg-charcoal/40 px-3.5 py-2 !text-parchment/90 backdrop-blur-md"
            >
              <span className="text-gold" aria-hidden>
                ✓
              </span>
              {b}
            </li>
          ))}
        </ul>
        <a
          href="#city-tours"
          className="laora-dest-kicker laora-hero-text-shadow mt-6 inline-flex items-center gap-2 !tracking-[0.2em]"
        >
          <span className="h-px w-8 bg-gold/70" aria-hidden />
          {scrollHint}
        </a>
      </div>
    </section>
  );
}