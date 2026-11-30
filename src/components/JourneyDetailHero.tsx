import Image from "next/image";
import Link from "next/link";
import { tourBookingEntryHref } from "@/lib/tours/tour-links";
import type { TourPackage } from "@/lib/sheets/packages";

type Copy = {
  backToAll: string;
  mostPopularLabel: string;
  includedTitle: string;
  bookFallback: string;
  bookNow: string;
};

export function JourneyDetailHero({
  pkg,
  copy,
  displayPrice,
}: {
  pkg: TourPackage;
  copy: Copy;
  displayPrice?: string;
}) {
  const hero = pkg.heroImageUrl;

  return (
    <article>
      <div className="border-b border-stone-200/80 bg-stone-100/40">
        <div className="mx-auto grid max-w-6xl gap-0 lg:grid-cols-[1fr_minmax(0,1.1fr)]">
          <div className="flex flex-col justify-center px-6 py-12 lg:px-8 lg:py-16">
            <Link
              href="/journeys"
              className="font-sans text-[10px] tracking-[0.2em] text-charcoal/55 uppercase hover:text-charcoal"
            >
              ← {copy.backToAll}
            </Link>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {pkg.popular ? (
                <span className="bg-gold px-2.5 py-1 font-sans text-[9px] font-bold tracking-[0.15em] text-parchment uppercase">
                  {copy.mostPopularLabel}
                </span>
              ) : null}
              <span className="font-sans text-[10px] tracking-[0.2em] text-gold uppercase">
                Makutharama studio
              </span>
            </div>
            <p className="mt-4 font-sans text-sm text-charcoal/70">
              ★ {pkg.rating.toFixed(1)}
              {pkg.reviewCount > 0 ? ` · ${pkg.reviewCount} reviews` : null} · {pkg.location} ·{" "}
              {pkg.durationLabel}
            </p>
            <h1 className="font-display mt-2 text-4xl leading-tight text-charcoal sm:text-5xl">{pkg.name}</h1>
            <p className="font-display mt-5 text-4xl text-charcoal">{displayPrice ?? pkg.price}</p>
            <p className="font-sans text-sm text-charcoal/55">{pkg.priceNote}</p>
            <p className="mt-6 max-w-lg font-sans text-base leading-relaxed text-charcoal/75">
              {pkg.description || copy.bookFallback}
            </p>
            <Link
              href={tourBookingEntryHref(pkg.slug)}
              className="mt-8 inline-flex w-fit items-center bg-charcoal px-8 py-3.5 font-sans text-[11px] font-semibold tracking-[0.2em] text-parchment uppercase transition hover:bg-charcoal/90"
            >
              {pkg.cta || copy.bookNow}
            </Link>
          </div>

          <div className="relative min-h-[280px] lg:min-h-[520px]">
            {hero ? (
              <>
                <Image
                  src={hero}
                  alt=""
                  fill
                  priority
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  unoptimized={hero.includes("drive.google.com")}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-stone-100/90 via-stone-100/20 to-transparent lg:from-stone-100/80" />
              </>
            ) : (
              <div className="flex h-full min-h-[280px] items-center justify-center bg-gradient-to-br from-stone-200 via-parchment to-gold/20 lg:min-h-[520px]">
                <p className="max-w-xs px-6 text-center font-sans text-sm text-charcoal/45">
                  Hero image — upload dari admin Packages
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <section className="px-6 py-14 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-2xl text-charcoal">{copy.includedTitle}</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pkg.features.map((feature) => (
              <li
                key={feature}
                className="border border-stone-200/90 bg-parchment px-5 py-4 font-sans text-sm leading-relaxed text-charcoal/80 shadow-sm"
              >
                <span className="mb-2 block font-sans text-[10px] font-semibold tracking-[0.2em] text-gold uppercase">
                  Included
                </span>
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  );
}