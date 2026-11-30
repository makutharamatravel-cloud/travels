import Link from "next/link";
import { SectionIntro } from "@/components/layout/SectionIntro";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getVisitorPricing } from "@/lib/currency/visitor-pricing";
import { tourBookingEntryHref, tourDetailHref } from "@/lib/tours/tour-links";
import type { TourPackage } from "@/lib/sheets/packages";

export async function Journeys({ packages }: { packages: TourPackage[] }) {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const { journeys } = dict;
  const pricing = await getVisitorPricing();

  return (
    <section id={journeys.id} className="border-y border-stone-200/80 px-6 py-20 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <SectionIntro align="center" bordered={false} eyebrow={journeys.eyebrow} />
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <article
              key={pkg.slug}
              className={`relative flex flex-col border bg-parchment p-8 ${
                pkg.popular ? "border-gold/60 shadow-md" : "border-stone-200"
              }`}
            >
              {pkg.popular ? (
                <span className="absolute -top-3 left-8 bg-gold px-3 py-1 font-sans text-[9px] font-bold tracking-[0.2em] text-parchment uppercase">
                  {journeys.mostPopularLabel}
                </span>
              ) : null}
              <h3 className="font-display text-2xl text-charcoal">{pkg.name}</h3>
              <ul className="mt-6 flex-1 space-y-3">
                {pkg.features.map((f) => (
                  <li
                    key={f}
                    className="flex gap-3 font-sans text-sm text-charcoal/75 before:mt-2 before:h-1 before:w-1 before:shrink-0 before:rounded-full before:bg-gold before:content-['']"
                  >
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-stone-200 pt-6">
                <div>
                  <p className="font-display text-3xl text-charcoal">{pkg.price}</p>
                  <p className="mt-1 font-sans text-xs text-charcoal/55">{pkg.priceNote}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href={tourDetailHref(pkg.slug)}
                    className="border border-charcoal/40 px-5 py-2.5 font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal uppercase hover:border-charcoal"
                  >
                    {journeys.detailsLabel}
                  </Link>
                  <Link
                    href={tourBookingEntryHref(pkg.slug)}
                    className="border border-charcoal bg-charcoal px-5 py-2.5 font-sans text-[10px] font-semibold tracking-[0.2em] text-parchment uppercase hover:bg-charcoal/90"
                  >
                    {pkg.cta || dict.tourCard.bookNow}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}