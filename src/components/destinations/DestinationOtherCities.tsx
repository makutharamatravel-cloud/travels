import Image from "next/image";
import Link from "next/link";
import { SectionIntro } from "@/components/layout/SectionIntro";
import type { HomeDestination } from "@/lib/destinations/types";
import type { DestinationTourCounts } from "@/lib/destinations/tour-counts";

type SectionLabels = {
  eyebrow: string;
  titleScript: string;
};

export function DestinationOtherCities({
  cities,
  countsBySlug,
  title,
  toursLabel,
  labels,
}: {
  cities: HomeDestination[];
  countsBySlug: Record<string, DestinationTourCounts>;
  title: string;
  toursLabel: string;
  labels: SectionLabels;
}) {
  if (cities.length === 0) return null;

  return (
    <section className="laora-dest-section border-t border-charcoal bg-charcoal text-parchment">
      <div className="mx-auto max-w-6xl">
        <SectionIntro
          eyebrow={labels.eyebrow}
          title={title}
          titleScript={labels.titleScript}
          className="[&_.laora-section-title]:text-parchment [&_.laora-section-eyebrow]:text-gold/90"
        />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cities.map((c) => {
            const n = countsBySlug[c.slug]?.total ?? 0;
            return (
              <Link
                key={c.slug}
                href={c.href}
                className="group flex gap-3 overflow-hidden rounded-lg border border-parchment/15 bg-parchment/5 p-2 transition hover:border-gold/50"
              >
                <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md">
                  {c.image ? (
                    <Image
                      src={c.image}
                      alt=""
                      fill
                      className="object-cover opacity-90 group-hover:opacity-100"
                      sizes="80px"
                      unoptimized={c.image.startsWith("http")}
                    />
                  ) : (
                    <div className="absolute inset-0 bg-stone-600" />
                  )}
                </div>
                <div className="min-w-0 py-0.5">
                  <p className="truncate font-display text-lg text-parchment">{c.name}</p>
                  <p className="font-sans text-sm text-parchment/65">
                    {n} {toursLabel}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}