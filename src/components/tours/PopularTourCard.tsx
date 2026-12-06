import Image from "next/image";
import Link from "next/link";
import { PackageDayAvailability } from "@/components/tours/PackageDayAvailability";
import { tourBookingEntryHref, tourDetailHref } from "@/lib/tours/tour-links";
import type { TourPackage } from "@/lib/sheets/packages";

function formatCardPercent(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

type Labels = {
  perPerson: string;
  bookNow: string;
  percentOff: string;
  reserve: string;
  save: string;
  reviews: string;
  durationHalf: string;
  durationFull: string;
};

export function PopularTourCard({
  pkg,
  labels,
  displayPrice,
  displayCompareAt,
  displayDiscountPercent,
  bookQuery,
  availabilityDate,
  availabilityLabels,
}: {
  pkg: TourPackage;
  labels: Labels;
  displayPrice?: string;
  displayCompareAt?: string | null;
  /** Set when the price comes from the chosen tier. 0 hides the old package discount. */
  displayDiscountPercent?: number | null;
  bookQuery?: string;
  availabilityDate?: string;
  availabilityLabels?: {
    fullyBooked: string;
    existingBooking: string;
    loading: string;
    timesOpen: string;
  };
}) {
  const priceLabel = displayPrice ?? pkg.price;
  const compareLabel = displayCompareAt ?? (displayPrice ? null : pkg.priceCompareAt);
  const showCompare = Boolean(compareLabel?.trim());
  const discountPct =
    displayDiscountPercent != null
      ? displayDiscountPercent
      : displayPrice
        ? 0
        : (pkg.discountPercent ?? 0);
  const showDiscountBadge = discountPct > 0;
  const detailHref = tourDetailHref(pkg.slug, bookQuery);
  const bookHref = tourBookingEntryHref(pkg.slug, bookQuery);
  const img = pkg.heroImageUrl;
  const durationTag =
    pkg.durationBucket === "full"
      ? labels.durationFull
      : pkg.durationBucket === "half"
        ? labels.durationHalf
        : null;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border-2 border-stone-200 bg-white shadow-[0_6px_28px_-8px_rgba(44,40,36,0.18)] transition duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-[0_12px_36px_-10px_rgba(44,40,36,0.22)]">
      <Link href={detailHref} className="relative block aspect-[5/4] overflow-hidden bg-stone-200 sm:aspect-[4/3]">
        {img ? (
          <Image
            src={img}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
            unoptimized={img.startsWith("http")}
          />
        ) : (
          <div className="flex h-full items-center justify-center font-sans text-[10px] tracking-[0.2em] text-charcoal/35 uppercase">
            {pkg.location}
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-charcoal/35 to-transparent" />
        {durationTag ? (
          <span className="absolute top-3 right-3 rounded-md border border-white/90 bg-charcoal/88 px-2 py-1 font-sans text-[9px] font-bold tracking-[0.14em] text-parchment uppercase shadow-md backdrop-blur-sm sm:text-[10px]">
            {durationTag}
          </span>
        ) : null}
        {showDiscountBadge ? (
          <span className="absolute top-3 left-3 rounded-md bg-gold px-3.5 py-2 font-sans text-sm font-extrabold tracking-[0.06em] text-charcoal uppercase shadow-[0_6px_28px_rgba(201,162,78,0.95),0_2px_8px_rgba(44,40,36,0.35)] ring-2 ring-white sm:text-[1.05rem] sm:px-4 sm:py-2.5">
            {labels.percentOff.replace("{percent}", formatCardPercent(discountPct))}
          </span>
        ) : null}
        <span className="absolute right-3 bottom-3 max-w-[calc(100%-1.5rem)] rounded-lg bg-white/95 px-2.5 py-1 font-sans text-[11px] font-semibold text-charcoal shadow-md backdrop-blur-sm sm:text-xs">
          <span className="text-gold" aria-hidden>
            ★
          </span>{" "}
          {pkg.rating.toFixed(1)}
          {pkg.reviewCount > 0 ? (
            <span className="font-medium text-charcoal/65">
              {" "}
              ({pkg.reviewCount} {labels.reviews})
            </span>
          ) : null}
        </span>
      </Link>

      <div className="flex flex-1 flex-col border-t-2 border-stone-100 px-4 py-4 sm:px-5 sm:py-5">
        <p className="font-sans text-[10px] font-medium tracking-[0.14em] text-charcoal/50 uppercase">
          {pkg.location}
          <span className="mx-1.5 text-stone-300">·</span>
          {pkg.durationLabel}
        </p>

        <Link href={detailHref} className="mt-2 block flex-1">
          <h3 className="font-display text-xl leading-snug text-charcoal line-clamp-2 transition group-hover:text-charcoal/85 sm:text-[1.35rem]">
            {pkg.name}
          </h3>
        </Link>

        {availabilityDate && availabilityLabels ? (
          <PackageDayAvailability
            packageSlug={pkg.slug}
            date={availabilityDate}
            labels={availabilityLabels}
          />
        ) : null}

        <div className="mt-4 border-t border-stone-200 pt-4">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              {showCompare ? (
                <p className="font-sans text-sm font-medium text-charcoal/40 line-through decoration-charcoal/35 decoration-2 sm:text-base">
                  {compareLabel}
                </p>
              ) : null}
              <p className="font-display text-[1.85rem] leading-none font-semibold tracking-tight text-charcoal sm:text-[2.2rem]">
                {priceLabel}
                <span className="ml-1.5 font-sans text-xs font-medium text-charcoal/55">{labels.perPerson}</span>
              </p>
              <Link
                href={detailHref}
                className="mt-2 inline-block font-sans text-[10px] tracking-[0.06em] text-charcoal/55 underline decoration-stone-300 underline-offset-[3px] transition hover:text-charcoal"
              >
                {labels.reserve}
              </Link>
            </div>
            <Link
              href={bookHref}
              className="laora-dest-cta laora-dest-cta--outline shrink-0 border-gold/55 bg-gold/[0.08] px-5 py-2.5 hover:border-gold hover:bg-gold hover:!text-charcoal"
            >
              {pkg.cta || labels.bookNow}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}