"use client";

import { useMemo, useState } from "react";
import {
  googleEmbedSrc,
  googleMapsPlaceUrl,
  stopMapEmbedQuery,
  stopMapOpenQuery,
  type TourItineraryStop,
} from "@/lib/tours/itinerary-types";

export function TourItineraryMap({
  stops,
  tourLocation,
  mapCaption,
  openInMaps,
  selectStopHint,
}: {
  stops: readonly TourItineraryStop[];
  tourLocation: string;
  mapCaption: string;
  openInMaps: string;
  selectStopHint: string;
}) {
  const [active, setActive] = useState(0);
  const safeIndex = Math.min(active, Math.max(0, stops.length - 1));

  const embedQueries = useMemo(
    () => stops.map((s) => stopMapEmbedQuery(s, tourLocation)),
    [stops, tourLocation],
  );
  const openQueries = useMemo(
    () => stops.map((s) => stopMapOpenQuery(s, tourLocation)),
    [stops, tourLocation],
  );

  const embedQuery = embedQueries[safeIndex] ?? tourLocation;
  const openQuery = openQueries[safeIndex] ?? tourLocation;
  const embedSrc = googleEmbedSrc(embedQuery, 15);
  const openHref = googleMapsPlaceUrl(openQuery);

  return (
    <div className="mt-8 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
      <div className="relative aspect-[16/10] min-h-[260px] w-full bg-stone-200">
        <iframe
          key={`map-stop-${safeIndex}-${embedQuery}`}
          title={stops[safeIndex]?.title ?? tourLocation}
          src={embedSrc}
          className="absolute inset-0 h-full w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
      <div className="border-t border-stone-200 bg-parchment/40 px-4 py-3 sm:px-5">
        <p className="font-sans text-xs leading-relaxed text-charcoal/60">{mapCaption}</p>
        <p className="mt-1 font-sans text-[11px] text-charcoal/45">{selectStopHint}</p>
        <a
          href={openHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex font-sans text-[10px] font-semibold tracking-[0.14em] text-gold uppercase hover:text-charcoal"
        >
          {openInMaps} →
        </a>
      </div>
      <ul className="divide-y divide-stone-200 border-t border-stone-200" role="listbox" aria-label={selectStopHint}>
        {stops.map((stop, index) => {
          const selected = index === safeIndex;
          return (
            <li key={`${stop.title}-${index}`}>
              <button
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => setActive(index)}
                className={`flex w-full gap-3 px-4 py-3.5 text-left transition sm:px-5 ${
                  selected ? "bg-gold/12" : "hover:bg-stone-50"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 font-sans text-[11px] font-bold ${
                    selected ? "border-gold bg-gold/20 text-charcoal" : "border-stone-300 text-charcoal/70"
                  }`}
                >
                  {index + 1}
                </span>
                <span>
                  <span className="block font-display text-base text-charcoal">{stop.title}</span>
                  <span className="mt-0.5 line-clamp-2 font-sans text-xs text-charcoal/60">{stop.body}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}