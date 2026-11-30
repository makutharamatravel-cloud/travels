import Link from "next/link";
import { HeroTrustBadges } from "@/components/hero/HeroTrustBadges";
import { HeroWayangShowcase } from "@/components/hero/HeroWayangShowcase";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export async function Hero() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const { hero } = dict;

  return (
    <section className="laora-hero-viewport relative flex min-h-0 flex-1 flex-col justify-center overflow-hidden px-6 py-4 lg:px-10 lg:py-2">
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.72fr)] lg:items-end lg:gap-10 lg:pb-2">
        <div className="laora-hero-copy z-[1] min-w-0 max-w-2xl">
          <p className="laora-section-eyebrow font-semibold">{hero.eyebrow}</p>
          <h1 className="font-display mt-1.5 text-[1.95rem] leading-[1.08] text-parchment sm:mt-2 sm:text-4xl sm:leading-[1.06] lg:text-[2.75rem] lg:leading-[1.05] xl:text-[3.1rem]">
            {hero.title}{" "}
            <span className="text-gold/95 italic">{hero.titleEmphasis}</span>
          </h1>
          <p className="mt-2 max-w-lg font-sans text-sm leading-relaxed text-parchment/92 sm:text-[0.95rem] lg:mt-3">
            {hero.body}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5 lg:mt-5">
            <Link
              href="/journeys"
              className="rounded-sm bg-gold px-5 py-2.5 font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal uppercase transition-opacity hover:opacity-90 sm:text-[11px]"
            >
              {hero.primaryCta}
            </Link>
            <Link
              href="/about"
              className="rounded-sm border border-parchment/60 px-5 py-2.5 font-sans text-[10px] font-semibold tracking-[0.16em] text-parchment uppercase transition-colors hover:bg-parchment/10 sm:text-[11px]"
            >
              {hero.secondaryCta}
            </Link>
          </div>

          <HeroTrustBadges className="mt-4 lg:mt-5" />

          <ul className="mt-3 hidden flex-wrap gap-x-4 gap-y-1 font-sans text-[9px] tracking-[0.12em] text-parchment/75 uppercase sm:flex lg:mt-4 lg:text-[10px]">
            {hero.trust.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-gold" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="hidden min-h-0 items-end justify-end lg:flex">
          <HeroWayangShowcase />
        </div>
      </div>
    </section>
  );
}