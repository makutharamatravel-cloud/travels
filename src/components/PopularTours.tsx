import Link from "next/link";
import { PopularToursBackdrop } from "@/components/decor/PopularToursBackdrop";
import { SectionIntro } from "@/components/layout/SectionIntro";
import { PopularToursClient } from "@/components/PopularToursClient";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getVisitorPackageQuotes } from "@/lib/currency/visitor-pricing";
import { getPackages } from "@/lib/sheets/packages";

export async function PopularTours() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const packages = await getPackages(locale);
  const quotes = await getVisitorPackageQuotes(packages);
  const copy = dict.popularTours;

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

  const cardLabels = {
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
    <section
      id="popular-tours"
      className="relative scroll-mt-[var(--site-header-offset)] overflow-hidden border-t border-stone-200 bg-parchment px-6 py-10 lg:px-8 lg:py-12"
    >
      <PopularToursBackdrop />

      <div className="relative z-[1] mx-auto max-w-6xl">
        <SectionIntro
          eyebrow={copy.eyebrow}
          title={copy.title}
          titleScript={copy.titleScript}
          subtitle={copy.subtitle}
          subtitleClamp
          aside={
            <Link
              href="/journeys"
              className="pb-0.5 font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal uppercase hover:text-gold"
            >
              {copy.viewAll} →
            </Link>
          }
        />

        <PopularToursClient
          packages={packages}
          cardLabels={cardLabels}
          priced={priced}
          tourSearchLabels={dict.tourSearch}
          sectionLabels={copy.find}
          emptyMessage={copy.emptyFiltered ?? copy.empty}
        />
      </div>
    </section>
  );
}