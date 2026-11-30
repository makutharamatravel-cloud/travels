import Image from "next/image";
import Link from "next/link";
import type { HomeDestination } from "@/lib/destinations/types";
import type { DestinationTourCounts } from "@/lib/destinations/tour-counts";

type Props = {
  destination: HomeDestination;
  counts: DestinationTourCounts;
  exploreLabel: string;
  toursLabel: string;
  soonLabel: string;
};

export function DestinationCityCard({ destination, counts, exploreLabel, toursLabel, soonLabel }: Props) {
  const tourLabel = `${counts.total} ${toursLabel}`;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[0_8px_32px_-14px_rgba(44,40,36,0.18)] transition hover:border-gold/45 hover:shadow-[0_16px_40px_-12px_rgba(44,40,36,0.22)]">
      <Link href={destination.href} className="relative block aspect-[16/10] overflow-hidden bg-stone-200">
        {destination.image ? (
          <Image
            src={destination.image}
            alt=""
            fill
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 768px) 100vw, 33vw"
            unoptimized={destination.image.startsWith("http")}
          />
        ) : null}
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-charcoal/90 px-3 py-1.5 font-sans text-[10px] font-bold tracking-wide text-parchment">
          <span aria-hidden>👤</span> {destination.available ? tourLabel : soonLabel}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h2 className="font-display text-2xl text-charcoal">{destination.name}</h2>
        <p className="mt-2 flex-1 font-sans text-xs leading-relaxed text-charcoal/72 sm:text-[13px]">
          {destination.body}
        </p>
        <div className="mt-5 flex justify-end">
          <Link
            href={destination.href}
            className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/10 px-4 py-2 font-sans text-[10px] font-bold tracking-[0.12em] text-charcoal uppercase transition hover:bg-gold hover:text-charcoal"
          >
            {destination.available ? `${exploreLabel} ${destination.name}` : soonLabel}
            <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}