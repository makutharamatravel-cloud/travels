"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type TourFeedbackCopy = {
  tour: string;
  tourPlaceholder: string;
  rating: string;
  ratingAria: string;
  name: string;
  email: string;
  emailHint: string;
  tourDate: string;
  review: string;
  reviewPlaceholder: string;
  submit: string;
  submitting: string;
  success: string;
  successHint: string;
  error: string;
  privacy: string;
  backToJourneys: string;
  submitAnother: string;
  viewTour: string;
};

type TourOption = { slug: string; name: string };

export function TourFeedbackForm({
  copy,
  tours,
  initialTourSlug = "",
}: {
  copy: TourFeedbackCopy;
  tours: TourOption[];
  initialTourSlug?: string;
}) {
  const defaultTour = useMemo(() => {
    if (initialTourSlug && tours.some((t) => t.slug === initialTourSlug)) return initialTourSlug;
    return tours[0]?.slug ?? "";
  }, [initialTourSlug, tours]);

  const [tourSlug, setTourSlug] = useState(defaultTour);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [tourDate, setTourDate] = useState("");
  const [review, setReview] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmittedTour, setLastSubmittedTour] = useState<string | null>(null);

  const labelClass =
    "font-sans text-[10px] font-semibold tracking-[0.18em] text-charcoal/55 uppercase";
  const inputClass =
    "mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 font-sans text-sm text-charcoal outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30";

  const displayStars = hoverRating || rating;

  function resetForAnother() {
    setReview("");
    setRating(0);
    setHoverRating(0);
    setStatus("idle");
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!rating) return;
    setSubmitting(true);
    setStatus("idle");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tourSlug,
          rating,
          name,
          email,
          tourDate,
          review,
        }),
      });
      if (res.ok) {
        setLastSubmittedTour(tourSlug);
        setStatus("ok");
        setReview("");
        setRating(0);
        setHoverRating(0);
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    } finally {
      setSubmitting(false);
    }
  }

  const viewTourSlug = lastSubmittedTour || tourSlug;

  return (
    <form onSubmit={onSubmit} className="laora-tour-book overflow-hidden">
      <div className="border-b border-stone-200/80 bg-white/60 px-5 py-5 sm:px-8">
        <p className="font-sans text-sm leading-relaxed text-charcoal/70">{copy.privacy}</p>
      </div>

      <div className="space-y-6 px-5 py-6 sm:px-8 sm:py-8">
        {status === "ok" ? (
          <div
            className="rounded-lg border border-gold/35 bg-gold/10 px-4 py-4"
            role="status"
          >
            <p className="font-display text-lg text-charcoal">{copy.success}</p>
            <p className="mt-1 font-sans text-sm text-charcoal/75">{copy.successHint}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {viewTourSlug ? (
                <Link
                  href={`/journeys/${encodeURIComponent(viewTourSlug)}`}
                  className="laora-dest-cta laora-dest-cta--outline inline-flex px-4 py-2 text-[10px]"
                >
                  {copy.viewTour}
                </Link>
              ) : null}
              <button
                type="button"
                onClick={resetForAnother}
                className="font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal uppercase underline decoration-gold/50 underline-offset-2"
              >
                {copy.submitAnother}
              </button>
            </div>
          </div>
        ) : null}

        <label className="block">
          <span className={labelClass}>{copy.tour}</span>
          <select
            className={`${inputClass} cursor-pointer`}
            value={tourSlug}
            onChange={(event) => setTourSlug(event.target.value)}
            required
          >
            {tours.length === 0 ? (
              <option value="">{copy.tourPlaceholder}</option>
            ) : (
              tours.map((tour) => (
                <option key={tour.slug} value={tour.slug}>
                  {tour.name}
                </option>
              ))
            )}
          </select>
        </label>

        <fieldset>
          <legend className={labelClass}>{copy.rating}</legend>
          <div
            className="mt-3 flex gap-1"
            role="radiogroup"
            aria-label={copy.ratingAria}
            onMouseLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                className="rounded-md px-1 py-0.5 text-3xl leading-none transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
                onMouseEnter={() => setHoverRating(value)}
                onClick={() => setRating(value)}
              >
                <span className={value <= displayStars ? "text-gold" : "text-stone-300"} aria-hidden>
                  ★
                </span>
                <span className="sr-only">{value} / 5</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>{copy.name}</span>
            <input
              className={inputClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              autoComplete="name"
            />
          </label>
          <label className="block">
            <span className={labelClass}>{copy.email}</span>
            <input
              type="email"
              className={inputClass}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
            <span className="mt-1 block font-sans text-xs text-charcoal/50">{copy.emailHint}</span>
          </label>
        </div>

        <label className="block">
          <span className={labelClass}>{copy.tourDate}</span>
          <input
            type="date"
            className={inputClass}
            value={tourDate}
            onChange={(event) => setTourDate(event.target.value)}
          />
        </label>

        <label className="block">
          <span className={labelClass}>{copy.review}</span>
          <textarea
            className={`${inputClass} min-h-[120px] resize-y`}
            value={review}
            onChange={(event) => setReview(event.target.value)}
            placeholder={copy.reviewPlaceholder}
            required
            rows={5}
          />
        </label>

        {status === "error" ? (
          <p
            className="rounded-lg border border-red-200/90 bg-red-50/90 px-4 py-3 font-sans text-sm text-red-900"
            role="alert"
          >
            {copy.error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting || !rating || tours.length === 0}
          className="laora-dest-cta laora-dest-cta--charcoal w-full py-3.5 disabled:!bg-stone-300 disabled:!text-stone-500"
        >
          {submitting ? copy.submitting : copy.submit}
        </button>

        <p className="text-center">
          <Link
            href="/journeys"
            className="font-sans text-xs text-charcoal/55 underline decoration-stone-300 underline-offset-2 hover:text-charcoal"
          >
            {copy.backToJourneys}
          </Link>
        </p>
      </div>
    </form>
  );
}