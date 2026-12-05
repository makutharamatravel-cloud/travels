"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { SectionIntro } from "@/components/layout/SectionIntro";
import type { CityGalleryItem } from "@/lib/destinations/city-profile-types";

type SectionLabels = {
  eyebrow: string;
  titleScript: string;
  prev: string;
  next: string;
};

export function DestinationCityGallery({
  galleryTitle,
  items,
  labels,
}: {
  galleryTitle: string;
  items: CityGalleryItem[];
  labels: SectionLabels;
}) {
  const slides = items.filter((item) => item.image.trim());
  const [index, setIndex] = useState(0);
  const total = slides.length;
  const current = slides[index];

  const go = useCallback(
    (delta: number) => {
      if (total === 0) return;
      setIndex((i) => (i + delta + total) % total);
    },
    [total],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (total === 0) return null;

  return (
    <section className="laora-dest-section border-t border-stone-200 bg-charcoal text-parchment">
      <div className="mx-auto max-w-6xl">
        <SectionIntro
          eyebrow={labels.eyebrow}
          title={galleryTitle}
          titleScript={labels.titleScript}
          className="[&_.laora-section-title]:text-parchment [&_.laora-section-eyebrow]:text-gold/90 [&_.laora-section-subtitle]:text-parchment/65"
        />

        <div className="relative mt-8">
          <figure className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-parchment/15 bg-charcoal/80 sm:aspect-[2/1]">
            {slides.map((g, i) => (
              <div
                key={`${g.title}-${g.image}`}
                className={`absolute inset-0 transition-opacity duration-500 ${
                  i === index ? "opacity-100" : "pointer-events-none opacity-0"
                }`}
                aria-hidden={i !== index}
              >
                <Image
                  src={g.image}
                  alt=""
                  fill
                  priority={i === 0}
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 1100px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/20 to-charcoal/10" />
                <figcaption className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-5 sm:p-6">
                  <span className="laora-dest-card-title !text-parchment sm:!text-[1.75rem]">{g.title}</span>
                  <span className="rounded-full border border-parchment/25 bg-charcoal/50 px-3 py-1 font-mono text-xs text-parchment/80 backdrop-blur-sm">
                    {String(i + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                  </span>
                </figcaption>
              </div>
            ))}
          </figure>

          {total > 1 ? (
            <>
              <NavButton
                dir="prev"
                label={labels.prev}
                className="left-3 sm:left-4"
                onClick={() => go(-1)}
              />
              <NavButton
                dir="next"
                label={labels.next}
                className="right-3 sm:right-4"
                onClick={() => go(1)}
              />
            </>
          ) : null}
        </div>

        {total > 1 ? (
          <div
            className="mt-4 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label={galleryTitle}
          >
            {slides.map((g, i) => (
              <button
                key={`thumb-${g.image}`}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={g.title}
                onClick={() => setIndex(i)}
                className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-[4.5rem] sm:w-28 ${
                  i === index
                    ? "border-gold ring-2 ring-gold/40"
                    : "border-parchment/20 opacity-75 hover:border-parchment/50 hover:opacity-100"
                }`}
              >
                <Image src={g.image} alt="" fill className="object-cover" sizes="112px" />
              </button>
            ))}
          </div>
        ) : null}

        {current ? (
          <p className="sr-only" aria-live="polite">
            {current.title}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function NavButton({
  dir,
  label,
  className,
  onClick,
}: {
  dir: "prev" | "next";
  label: string;
  className: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-parchment/30 bg-charcoal/75 text-parchment shadow-lg backdrop-blur-md transition hover:border-gold hover:bg-charcoal hover:text-gold sm:h-12 sm:w-12 ${className}`}
    >
      <span className="text-lg leading-none" aria-hidden>
        {dir === "prev" ? "‹" : "›"}
      </span>
    </button>
  );
}