import { PopularTourCard } from "@/components/tours/PopularTourCard";
import type { TourPackage } from "@/lib/sheets/packages";

type CardLabels = {
  perPerson: string;
  bookNow: string;
  percentOff: string;
  reserve: string;
  save: string;
  reviews: string;
  durationHalf: string;
  durationFull: string;
};

export function JourneyDetailRelated({
  title,
  packages,
  priceBySlug,
  compareBySlug,
  discountBySlug,
  labels,
}: {
  title: string;
  packages: TourPackage[];
  priceBySlug: Record<string, string>;
  compareBySlug: Record<string, string | null>;
  discountBySlug?: Record<string, number | null>;
  labels: CardLabels;
}) {
  if (packages.length === 0) return null;

  return (
    <section className="border-t border-stone-200 bg-stone-50/50 py-16">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <h2 className="font-display text-2xl text-charcoal sm:text-3xl">{title}</h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <li key={pkg.slug}>
              <PopularTourCard
                pkg={pkg}
                labels={labels}
                displayPrice={priceBySlug[pkg.slug]}
                displayCompareAt={compareBySlug[pkg.slug] ?? null}
                displayDiscountPercent={discountBySlug?.[pkg.slug] ?? 0}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}