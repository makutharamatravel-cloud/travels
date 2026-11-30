import { JavaDestinationMap } from "@/components/destinations/JavaDestinationMap";
import { DestinationCityCard } from "@/components/destinations/DestinationCityCard";
import { PageIntro } from "@/components/layout/PageIntro";
import { SectionIntro } from "@/components/layout/SectionIntro";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { countToursBySlug } from "@/lib/destinations/tour-counts";
import { getHomeDestinations } from "@/lib/sheets/destinations";
import { getPackages } from "@/lib/sheets/packages";

export const instant = false;

export async function generateMetadata() {
  const locale = await getLocale();
  const page = getDictionary(locale).destinationIndexPage;
  return {
    title: `${page.title} | ${getDictionary(locale).site.name}`,
    description: page.subtitle,
  };
}

export default async function DestinationIndexPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const page = dict.destinationIndexPage;
  const carousel = dict.destinationCarousel;
  const destinations = await getHomeDestinations(locale);
  const packages = await getPackages(locale);
  const countsBySlug = countToursBySlug(packages, destinations);

  return (
    <SiteShell>
      <section className="border-b border-stone-200/80 bg-stone-100/35 px-6 py-12 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-6xl">
          <PageIntro eyebrow={page.eyebrow} title={page.title} subtitle={page.subtitle} className="max-w-2xl" />
        </div>
      </section>

      <section className="px-6 py-10 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-6xl">
          <JavaDestinationMap
            destinations={destinations}
            labels={{
              soonLabel: carousel.soonLabel,
              availableLabel: carousel.availableLabel ?? "Available now",
              mapHint: carousel.mapHint ?? "Indonesia · select a marker",
              selectDestination: carousel.selectDestination ?? "Curated for you",
            }}
          />
        </div>
      </section>

      <section className="border-t border-stone-200 bg-parchment px-6 py-14 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-6xl">
          <SectionIntro
            eyebrow={page.eyebrow}
            title={page.citiesTitle}
            titleScript={page.citiesTitleScript}
            subtitle={page.citiesSubtitle}
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {destinations.map((d) => (
              <DestinationCityCard
                key={d.slug}
                destination={d}
                counts={countsBySlug[d.slug] ?? { total: 0, dayTrip: 0, multiDay: 0 }}
                exploreLabel={page.exploreCity}
                toursLabel={page.toursLabel}
                soonLabel={carousel.soonLabel}
              />
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}