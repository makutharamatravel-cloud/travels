import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";
import { DestinationCityGallery } from "@/components/destinations/DestinationCityGallery";
import { DestinationCityHero } from "@/components/destinations/DestinationCityHero";
import { DestinationCityProfileSections } from "@/components/destinations/DestinationCityProfileSections";
import { DestinationCityTestimonials } from "@/components/destinations/DestinationCityTestimonials";
import { DestinationCityToursSection } from "@/components/destinations/DestinationCityToursSection";
import { DestinationOtherCities } from "@/components/destinations/DestinationOtherCities";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getCityProfile } from "@/lib/destinations/city-profile";
import { countToursBySlug, countToursForDestination } from "@/lib/destinations/tour-counts";
import { formatViewAllCityTours, journeysLocationHref } from "@/lib/destinations/view-all-tours";
import { getDestinationBySlug, getHomeDestinations } from "@/lib/sheets/destinations";
import { getVisitorPackageQuotes } from "@/lib/currency/visitor-pricing";
import { filterPackages, getPackages } from "@/lib/sheets/packages";

type Props = { params: Promise<{ slug: string }> };

export const instant = false;

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const profile = await getCityProfile(slug, locale);
  const dict = getDictionary(locale);
  if (profile) return { title: `${profile.heroTitle} | ${dict.site.name}` };
  const meta = await getDestinationBySlug(slug, locale);
  return { title: `${meta?.name ?? slug} | ${dict.site.name}` };
}

export default async function DestinationCityPage({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const meta = await getDestinationBySlug(slug, locale);
  const profile = await getCityProfile(slug, locale);

  if (!profile || !meta?.available) {
    const place = meta?.name ?? slug.charAt(0).toUpperCase() + slug.slice(1);
    return (
      <SiteShell>
        <section className="mx-auto max-w-2xl px-6 py-24 text-center lg:px-8">
          <h1 className="font-display text-3xl text-charcoal">
            {place} — {dict.destinationPlaceholder.title}
          </h1>
          <p className="mt-6 font-sans text-sm text-charcoal/70">
            {meta?.body ?? dict.destinationPlaceholder.body}
          </p>
          <Link
            href="/contact"
            className="mt-8 inline-block bg-charcoal px-6 py-3 font-sans text-[10px] tracking-[0.2em] text-parchment uppercase"
          >
            {dict.destinationPlaceholder.cta}
          </Link>
        </section>
      </SiteShell>
    );
  }

  const allPackages = await getPackages(locale);
  const locationNeedle = meta.name.split(" ")[0] ?? meta.name;
  const packages = filterPackages(allPackages, {
    location: locationNeedle,
    page: 1,
    pageSize: 99,
  });
  const quotes = await getVisitorPackageQuotes(packages);
  const priced = Object.fromEntries(
    packages.map((pkg) => [
      pkg.slug,
      {
        displayPrice: quotes.priceBySlug[pkg.slug] ?? "",
        displayCompareAt: quotes.compareBySlug?.[pkg.slug] ?? null,
        displayDiscountPercent: quotes.discountBySlug?.[pkg.slug] ?? 0,
      },
    ]),
  );

  const destinations = await getHomeDestinations(locale);
  const countsBySlug = countToursBySlug(allPackages, destinations);
  const tourCounts = countToursForDestination(allPackages, meta);
  const others = destinations.filter((d) => d.slug !== slug);

  const ui = dict.destinationCityUi;
  const tourCardLabels = {
    perPerson: dict.tourCard.perPerson,
    bookNow: dict.tourCard.bookNow,
    percentOff: dict.tourCard.percentOff,
    reserve: dict.tourCard.reserveDetail,
    save: dict.tourCard.save,
    reviews: dict.tourCard.reviews,
    durationHalf: dict.tourSearch.durationHalf,
    durationFull: dict.tourSearch.durationFull,
  };

  return (
    <SiteShell>
      <DestinationCityHero profile={profile} scrollHint={ui.scrollHint} />
      <DestinationCityToursSection
        packages={packages}
        title={profile.toursTitle}
        intro={profile.toursIntro}
        eyebrow={ui.toursEyebrow}
        titleScript={ui.toursTitleScript}
        viewAllHref={journeysLocationHref(locationNeedle)}
        viewAllLabel={formatViewAllCityTours(ui.viewAllTours, meta.name)}
        cardLabels={tourCardLabels}
        priced={priced}
        tabAll={ui.tabAll}
        tabHalf={dict.toursList.tabsHalf}
        tabFull={dict.toursList.tabsFull}
        counts={tourCounts}
      />
      <DestinationCityProfileSections profile={profile} ui={ui} cityName={meta.name} locale={locale} />
      <DestinationCityGallery
        galleryTitle={profile.galleryTitle}
        items={profile.gallery}
        labels={{
          eyebrow: ui.galleryEyebrow,
          titleScript: ui.galleryTitleScript,
          prev: ui.galleryPrev,
          next: ui.galleryNext,
        }}
      />
      <DestinationCityTestimonials
        profile={profile}
        labels={{ eyebrow: ui.testimonialsEyebrow, titleScript: ui.testimonialsTitleScript }}
      />
      <DestinationOtherCities
        cities={others}
        countsBySlug={countsBySlug}
        title={profile.exploreOthersTitle}
        toursLabel={dict.destinationIndexPage.toursLabel}
        labels={{ eyebrow: ui.exploreEyebrow, titleScript: ui.exploreTitleScript }}
      />
    </SiteShell>
  );
}