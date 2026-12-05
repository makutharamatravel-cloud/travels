"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PopularToursBackdrop } from "@/components/decor/PopularToursBackdrop";
import { SectionIntro } from "@/components/layout/SectionIntro";
import type { TourPackage } from "@/lib/sheets/packages";
import { PopularTourCard } from "@/components/tours/PopularTourCard";

type Tab = "all" | "day_trip" | "multi_day";

type Props = {
  packages: TourPackage[];
  title: string;
  intro: string;
  eyebrow: string;
  titleScript: string;
  viewAllHref: string;
  viewAllLabel: string;
  cardLabels: React.ComponentProps<typeof PopularTourCard>["labels"];
  priced: Record<
    string,
    { displayPrice: string; displayCompareAt: string | null; displayDiscountPercent?: number | null }
  >;
  tabAll: string;
  tabDay: string;
  tabMulti: string;
  counts: { total: number; dayTrip: number; multiDay: number };
};

export function DestinationCityToursSection({
  packages,
  title,
  intro,
  eyebrow,
  titleScript,
  viewAllHref,
  viewAllLabel,
  cardLabels,
  priced,
  tabAll,
  tabDay,
  tabMulti,
  counts,
}: Props) {
  const [tab, setTab] = useState<Tab>("all");

  const visible = useMemo(() => {
    if (tab === "day_trip") return packages.filter((p) => p.dayType === "day_trip");
    if (tab === "multi_day") return packages.filter((p) => p.dayType === "multi_day");
    return packages;
  }, [packages, tab]);

  const chips: { id: Tab; label: string; n: number }[] = [
    { id: "all", label: tabAll, n: counts.total },
    { id: "day_trip", label: tabDay, n: counts.dayTrip },
    { id: "multi_day", label: tabMulti, n: counts.multiDay },
  ];

  return (
    <section
      id="city-tours"
      className="laora-dest-section relative scroll-mt-[var(--site-header-offset)] overflow-hidden border-t border-stone-200 bg-parchment"
    >
      <PopularToursBackdrop />

      <div className="relative z-[1] mx-auto max-w-6xl">
        <SectionIntro eyebrow={eyebrow} title={title} titleScript={titleScript} subtitle={intro} />

        <div
          className="mt-6 inline-flex flex-wrap gap-0.5 rounded-full border border-stone-200 bg-white p-0.5 shadow-sm"
          role="tablist"
          aria-label={title}
        >
          {chips.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={tab === c.id}
              onClick={() => setTab(c.id)}
              className={`laora-dest-kicker rounded-full px-4 py-2 !tracking-[0.1em] transition ${
                tab === c.id
                  ? "bg-charcoal !text-parchment shadow-md"
                  : "!text-charcoal/60 hover:bg-stone-50 hover:!text-charcoal"
              }`}
            >
              {c.label}
              <span className={`ml-1.5 ${tab === c.id ? "text-gold" : "opacity-50"}`}>{c.n}</span>
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <p className="laora-dest-body mt-10 rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center">
            —
          </p>
        ) : (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {visible.map((pkg) => (
              <PopularTourCard
                key={pkg.slug}
                pkg={pkg}
                labels={cardLabels}
                displayPrice={priced[pkg.slug]?.displayPrice}
                displayCompareAt={priced[pkg.slug]?.displayCompareAt}
                displayDiscountPercent={priced[pkg.slug]?.displayDiscountPercent}
              />
            ))}
          </div>
        )}

        <div className="mt-8 flex justify-center">
          <Link
            href={viewAllHref}
            className="laora-dest-cta laora-dest-cta--outline group gap-2 border-charcoal/20 bg-white hover:border-gold hover:text-gold"
          >
            {viewAllLabel}
            <span className="transition group-hover:translate-x-0.5" aria-hidden>
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}