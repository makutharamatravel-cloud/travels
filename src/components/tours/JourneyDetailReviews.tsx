import Link from "next/link";
import type { TourGuestReview } from "@/lib/tours/itinerary-types";

type Labels = {
  title: string;
  basedOn: string;
  verifiedGuest: string;
  share?: string;
  shareHref?: string;
};

export function JourneyDetailReviews({
  rating,
  reviewCount,
  reviews,
  labels,
}: {
  rating: number;
  reviewCount: number;
  reviews: readonly TourGuestReview[];
  labels: Labels;
}) {
  if (reviews.length === 0) return null;

  const basedOn =
    reviewCount > 0
      ? labels.basedOn
          .replace("{rating}", rating.toFixed(1))
          .replace("{count}", String(reviewCount))
      : labels.basedOn.replace("{rating}", rating.toFixed(1)).replace("{count}", String(reviews.length));

  return (
    <section className="mt-14" aria-labelledby="tour-reviews-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="tour-reviews-heading" className="font-display text-2xl text-charcoal">
            {labels.title}
          </h2>
          <p className="mt-2 font-sans text-sm text-charcoal/65">{basedOn}</p>
          {labels.share ? (
            <Link
              href={labels.shareHref ?? "/feedback"}
              className="mt-2 inline-block font-sans text-sm text-charcoal/70 underline decoration-gold/50 underline-offset-2 hover:text-charcoal"
            >
              {labels.share}
            </Link>
          ) : null}
        </div>
        <div className="paper-shadow rounded-xl border border-stone-200/90 bg-gradient-to-br from-white to-parchment/80 px-5 py-3 text-center ring-1 ring-gold/10">
          <p className="laora-dest-stat text-charcoal">
            <span className="text-gold" aria-hidden>
              ★
            </span>{" "}
            {rating.toFixed(1)}
          </p>
        </div>
      </div>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {reviews.map((review) => (
          <li
            key={review.id ?? `${review.author}-${review.dateLabel}-${review.body.slice(0, 24)}`}
            className="paper-shadow flex flex-col rounded-xl border border-stone-200/90 bg-white p-5 transition hover:border-gold/30"
          >
            <div className="flex flex-wrap items-center gap-2">
              <StarRow rating={review.rating} />
              {review.verified ? (
                <span className="rounded-md bg-gold/15 px-2 py-0.5 font-sans text-[9px] font-bold tracking-[0.12em] text-charcoal uppercase">
                  {labels.verifiedGuest}
                </span>
              ) : null}
            </div>
            <p className="mt-3 flex-1 font-sans text-sm leading-relaxed text-charcoal/80">{review.body}</p>
            <p className="mt-4 font-sans text-xs text-charcoal/50">
              <span className="font-medium text-charcoal/70">{review.author}</span>
              <span className="mx-1.5 text-stone-300">·</span>
              {review.dateLabel}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StarRow({ rating }: { rating: number }) {
  const full = Math.round(Math.min(5, Math.max(1, rating)));
  return (
    <span className="font-sans text-sm text-gold" aria-label={`${rating} out of 5`}>
      {"★".repeat(full)}
      <span className="text-stone-300">{"★".repeat(5 - full)}</span>
    </span>
  );
}