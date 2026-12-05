"use client";

import { useMemo, useState } from "react";
import type { TourPackage } from "@/lib/sheets/packages";
import { PopularTourCard } from "@/components/tours/PopularTourCard";
import { PopularToursSearchBar } from "@/components/tours/PopularToursSearchBar";

export type DurationFilter = "all" | "half" | "full";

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

type Props = {
  packages: TourPackage[];
  cardLabels: CardLabels;
  priced: Record<
    string,
    {
      displayPrice: string;
      displayCompareAt: string | null;
      displayDiscountPercent?: number | null;
    }
  >;
  tourSearchLabels: React.ComponentProps<typeof PopularToursSearchBar>["labels"];
  sectionLabels: React.ComponentProps<typeof PopularToursSearchBar>["sectionLabels"];
  emptyMessage: string;
};

function sortForHome(list: TourPackage[]): TourPackage[] {
  return [...list].sort((a, b) => {
    if (a.popular !== b.popular) return a.popular ? -1 : 1;
    const ra = a.popularRank ?? 999;
    const rb = b.popularRank ?? 999;
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name);
  });
}

export function PopularToursClient({
  packages,
  cardLabels,
  priced,
  tourSearchLabels,
  sectionLabels,
  emptyMessage,
}: Props) {
  const [duration, setDuration] = useState<DurationFilter>("all");

  const visible = useMemo(() => {
    let list = packages;
    if (duration === "half") list = list.filter((p) => p.durationBucket === "half");
    if (duration === "full") list = list.filter((p) => p.durationBucket === "full");
    return sortForHome(list);
  }, [packages, duration]);

  return (
    <>
      <PopularToursSearchBar
        labels={tourSearchLabels}
        sectionLabels={sectionLabels}
        durationFilter={duration}
        onDurationFilter={setDuration}
      />

      {visible.length === 0 ? (
        <p className="mt-8 font-sans text-sm text-charcoal/55">{emptyMessage}</p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {visible.map((pkg) => {
            const price = priced[pkg.slug];
            return (
              <PopularTourCard
                key={pkg.slug}
                pkg={pkg}
                labels={cardLabels}
                displayPrice={price?.displayPrice}
                displayCompareAt={price?.displayCompareAt}
                displayDiscountPercent={price?.displayDiscountPercent}
              />
            );
          })}
        </div>
      )}
    </>
  );
}