"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { earliestBookableIso } from "@/lib/booking/lead-time";
import type { DurationFilter } from "@/components/PopularToursClient";

type Labels = {
  location: string;
  duration: string;
  durationHalf: string;
  durationFull: string;
  durationAny: string;
  date: string;
  search: string;
};

type Props = {
  labels: Labels;
  sectionLabels: {
    findHeading: string;
    findCta: string;
    quickHalf: string;
    quickFull: string;
    quickAll: string;
  };
  durationFilter?: DurationFilter;
  onDurationFilter?: (value: DurationFilter) => void;
};

const chipBase =
  "inline-flex min-w-[4.5rem] items-center justify-center rounded-md border px-2.5 py-1.5 font-sans text-[9px] font-semibold tracking-[0.1em] uppercase transition";
const chip =
  `${chipBase} border-stone-200 bg-parchment text-charcoal hover:border-gold/60 hover:bg-white`;
const chipStrong =
  `${chipBase} border-charcoal bg-charcoal text-parchment hover:bg-charcoal/92`;

const field =
  "w-full min-w-0 rounded-md border border-stone-200 bg-white px-2.5 py-2 font-sans text-sm text-charcoal shadow-inner shadow-stone-200/30 outline-none focus:border-gold focus:ring-1 focus:ring-gold/30";

export function PopularToursSearchBar({
  labels,
  sectionLabels,
  durationFilter = "all",
  onDurationFilter,
}: Props) {
  const router = useRouter();
  const minDate = useMemo(() => earliestBookableIso(), []);
  const [location, setLocation] = useState("Jakarta");
  const [date, setDate] = useState("");

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (location.trim()) params.set("location", location.trim());
    if (date) params.set("date", date);
    router.push(`/journeys${params.toString() ? `?${params}` : ""}`);
  }

  return (
    <div className="mt-4 rounded-xl border-2 border-stone-200/90 bg-white p-3 shadow-sm sm:p-3.5">
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-3"
      >
        <div className="flex flex-wrap items-center gap-1.5 lg:shrink-0" role="group" aria-label={sectionLabels.findHeading}>
          <span className="sr-only">{sectionLabels.findHeading}</span>
          <button
            type="button"
            onClick={() => onDurationFilter?.("half")}
            className={durationFilter === "half" ? chipStrong : chip}
            aria-pressed={durationFilter === "half"}
          >
            {sectionLabels.quickHalf}
          </button>
          <button
            type="button"
            onClick={() => onDurationFilter?.("full")}
            className={durationFilter === "full" ? chipStrong : chip}
            aria-pressed={durationFilter === "full"}
          >
            {sectionLabels.quickFull}
          </button>
          <button
            type="button"
            onClick={() => onDurationFilter?.("all")}
            className={durationFilter === "all" ? chipStrong : chip}
            aria-pressed={durationFilter === "all"}
            title={sectionLabels.quickAll}
          >
            {sectionLabels.quickAll || "All tours"}
          </button>
        </div>

        <div className="hidden h-8 w-px shrink-0 bg-stone-200 lg:block" aria-hidden />

        <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:gap-2">
          <label className="col-span-2 sm:col-span-1">
            <span className="sr-only">{labels.location}</span>
            <input
              className={field}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={labels.location}
              autoComplete="off"
            />
          </label>
          <label className="col-span-2 sm:col-span-1">
            <span className="sr-only">{labels.date}</span>
            <input
              type="date"
              className={field}
              min={minDate}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label={labels.date}
            />
          </label>
          <button
            type="submit"
            className="col-span-2 flex h-[38px] items-center justify-center rounded-md bg-charcoal px-4 font-sans text-[10px] font-bold tracking-[0.12em] text-parchment uppercase transition hover:bg-charcoal/90 sm:col-span-1"
          >
            {sectionLabels.findCta}
          </button>
        </div>
      </form>
    </div>
  );
}