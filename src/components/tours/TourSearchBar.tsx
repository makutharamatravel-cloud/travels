"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { earliestBookableIso } from "@/lib/booking/lead-time";

type Labels = {
  location: string;
  duration: string;
  durationHalf: string;
  durationFull: string;
  durationAny: string;
  date: string;
  search: string;
};

export function TourSearchBar({
  labels,
  className = "",
  onSubmitted,
  initialLocation = "Jakarta",
  initialDuration = "",
  initialDate = "",
}: {
  labels: Labels;
  className?: string;
  onSubmitted?: () => void;
  initialLocation?: string;
  initialDuration?: string;
  initialDate?: string;
}) {
  const router = useRouter();
  const [location, setLocation] = useState(initialLocation);
  const [duration, setDuration] = useState(initialDuration);
  const minDate = useMemo(() => earliestBookableIso(), []);
  const [date, setDate] = useState(initialDate);

  useEffect(() => {
    setLocation(initialLocation);
    setDuration(initialDuration);
    setDate(initialDate);
  }, [initialLocation, initialDuration, initialDate]);

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (location.trim()) params.set("location", location.trim());
    if (duration) params.set("duration", duration);
    if (date) params.set("date", date);
    onSubmitted?.();
    router.push(`/journeys${params.toString() ? `?${params}` : ""}`);
  }

  const fieldClass =
    "w-full rounded-md border border-stone-200 bg-white px-3 py-2.5 font-sans text-sm text-charcoal shadow-inner shadow-stone-200/25 outline-none focus:border-gold focus:ring-1 focus:ring-gold/30";

  return (
    <form
      onSubmit={onSubmit}
      className={`box-border grid w-full min-w-0 max-w-full gap-3 rounded-xl border border-stone-200/90 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end ${className}`}
    >
      <label className="block text-left">
        <span className="font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal/55 uppercase">
          {labels.location}
        </span>
        <input className={`${fieldClass} mt-1`} value={location} onChange={(e) => setLocation(e.target.value)} />
      </label>
      <label className="block text-left">
        <span className="font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal/55 uppercase">
          {labels.duration}
        </span>
        <select className={`${fieldClass} mt-1`} value={duration} onChange={(e) => setDuration(e.target.value)}>
          <option value="">{labels.durationAny}</option>
          <option value="half">{labels.durationHalf}</option>
          <option value="full">{labels.durationFull}</option>
        </select>
      </label>
      <label className="block text-left">
        <span className="font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal/55 uppercase">
          {labels.date}
        </span>
        <input
          type="date"
          className={`${fieldClass} mt-1`}
          min={minDate}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <button
        type="submit"
        className="laora-dest-cta laora-dest-cta--charcoal h-[42px] w-full shrink-0 sm:col-span-2 lg:col-span-1 lg:mt-[22px] lg:w-auto lg:min-w-[7.25rem]"
      >
        {labels.search}
      </button>
    </form>
  );
}