import Link from "next/link";
import { tourBookingEntryHref, tourDetailHref } from "@/lib/tours/tour-links";
import type { TourPackage } from "@/lib/sheets/packages";

type Labels = {
  topChoice: string;
  featured: string;
  perPerson: string;
  bookNow: string;
  explore: string;
  reviews: string;
};

export function TourPackageCard({
  pkg,
  labels,
  bookQuery,
  displayPrice,
  displayCompareAt,
}: {
  pkg: TourPackage;
  labels: Labels;
  bookQuery?: string;
  displayPrice?: string;
  displayCompareAt?: string;
}) {
  const detailHref = tourDetailHref(pkg.slug, bookQuery);
  const bookHref = tourBookingEntryHref(pkg.slug, bookQuery);
  const badgeLabel =
    pkg.badge === "top_choice" ? labels.topChoice : pkg.badge === "featured" ? labels.featured : null;

  return (
    <article className="paper-shadow group flex h-full flex-col overflow-hidden border border-stone-200 bg-parchment transition hover:border-gold/50">
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          {badgeLabel ? (
            <span className="bg-charcoal px-2 py-0.5 font-sans text-[9px] font-bold tracking-[0.12em] text-parchment uppercase">
              {badgeLabel}
            </span>
          ) : null}
          {pkg.discountPercent ? (
            <span className="bg-gold/15 px-2 py-0.5 font-sans text-[9px] font-bold tracking-[0.12em] text-charcoal uppercase">
              {pkg.discountPercent}% off
            </span>
          ) : null}
          <span className="ml-auto font-sans text-xs text-charcoal/70">
            ★ {pkg.rating.toFixed(1)}
            {pkg.reviewCount > 0 ? (
              <span className="text-charcoal/45"> · {pkg.reviewCount} {labels.reviews}</span>
            ) : null}
          </span>
        </div>
        <h3 className="font-display mt-4 text-xl leading-snug text-charcoal group-hover:text-charcoal/90">
          {pkg.name}
        </h3>
        <p className="mt-2 font-sans text-[11px] tracking-[0.12em] text-charcoal/50 uppercase">
          {pkg.location} · {pkg.durationLabel}
        </p>
        {pkg.description ? (
          <p className="mt-3 line-clamp-2 font-sans text-sm text-charcoal/65">{pkg.description}</p>
        ) : null}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-stone-200 pt-5">
          <div>
            {pkg.priceCompareAt || displayCompareAt ? (
              <p className="font-sans text-sm font-medium text-charcoal/40 line-through decoration-2">
                {displayCompareAt ?? pkg.priceCompareAt}
              </p>
            ) : null}
            <p className="font-display text-[1.65rem] font-semibold leading-tight text-charcoal sm:text-2xl">
              {displayPrice ?? pkg.price}
              <span className="ml-1 font-sans text-[10px] font-semibold text-charcoal/50">
                {labels.perPerson}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={detailHref}
              className="border border-charcoal/35 px-3 py-2 font-sans text-[9px] font-semibold tracking-[0.15em] text-charcoal uppercase hover:border-charcoal"
            >
              {labels.explore}
            </Link>
            <Link
              href={bookHref}
              className="bg-charcoal px-3 py-2 font-sans text-[9px] font-semibold tracking-[0.15em] text-parchment uppercase hover:bg-charcoal/90"
            >
              {pkg.cta || labels.bookNow}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}