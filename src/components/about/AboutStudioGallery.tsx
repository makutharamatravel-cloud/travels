"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getStudioGoogleMapsUrl } from "@/lib/site-contact";
import { SectionIntro } from "@/components/layout/SectionIntro";
import {
  studioGalleryItems,
  type StudioGalleryCategory,
  type StudioGalleryItem,
} from "@/lib/about/studio-gallery";
import type { Locale } from "@/i18n/config";

type GalleryCopy = {
  eyebrow: string;
  title: string;
  titleScript: string;
  intro: string;
  close: string;
  prev: string;
  next: string;
  all: string;
  more: string;
  moreAria: string;
  collapse: string;
  categories: Record<StudioGalleryCategory, string>;
  footnote: {
    lead: string;
    address: string;
    mid: string;
    visit: string;
    and: string;
    demo: string;
  };
};

const galleryCategories: StudioGalleryCategory[] = ["wayang", "workshop", "studio", "performance"];

/** Foto awal sebelum tile “lainnya” di akhir baris. */
const GALLERY_PREVIEW_MAX = 11;

function rowSpanClass(span: StudioGalleryItem["span"]) {
  if (span === 3) return "row-span-2 sm:row-span-3";
  if (span === 2) return "row-span-2";
  return "row-span-1";
}

export function AboutStudioGallery({ locale, copy }: { locale: Locale; copy: GalleryCopy }) {
  const [filter, setFilter] = useState<StudioGalleryCategory | "all">("all");
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  const visible = useMemo(
    () => (filter === "all" ? studioGalleryItems : studioGalleryItems.filter((i) => i.category === filter)),
    [filter],
  );

  const categoriesInUse = useMemo(() => {
    const set = new Set(studioGalleryItems.map((i) => i.category));
    return galleryCategories.filter((c) => set.has(c));
  }, []);

  const close = useCallback(() => setOpenIndex(null), []);

  useEffect(() => {
    setOpenIndex(null);
    setExpanded(false);
  }, [filter]);

  const hiddenCount = Math.max(0, visible.length - GALLERY_PREVIEW_MAX);
  const showMoreTile = !expanded && hiddenCount > 0;
  const gridItems = expanded || hiddenCount === 0 ? visible : visible.slice(0, GALLERY_PREVIEW_MAX);

  useEffect(() => {
    if (openIndex === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") setOpenIndex((i) => (i === null ? null : (i + 1) % visible.length));
      if (event.key === "ArrowLeft")
        setOpenIndex((i) => (i === null ? null : (i - 1 + visible.length) % visible.length));
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [openIndex, visible.length, close]);

  const active = openIndex !== null ? visible[openIndex] : null;
  const altFor = (item: StudioGalleryItem) => (locale === "id" ? item.alt.id : item.alt.en);

  return (
    <section className="border-t border-stone-200/80 bg-parchment px-6 py-16 lg:px-8 lg:py-20">
      <div className="mx-auto max-w-6xl">
        <SectionIntro
          eyebrow={copy.eyebrow}
          title={copy.title}
          titleScript={copy.titleScript}
          subtitle={copy.intro}
          className="max-w-2xl"
        />

        {categoriesInUse.length > 1 ? (
          <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label={copy.eyebrow}>
            <FilterChip active={filter === "all"} onClick={() => setFilter("all")} label={copy.all} />
            {categoriesInUse.map((cat) => (
              <FilterChip
                key={cat}
                active={filter === cat}
                onClick={() => setFilter(cat)}
                label={copy.categories[cat]}
              />
            ))}
          </div>
        ) : null}

        <ul className="mt-8 grid auto-rows-[7.5rem] grid-cols-2 gap-2 sm:auto-rows-[9rem] md:grid-cols-3 md:gap-3 lg:grid-cols-4 lg:auto-rows-[10rem]">
          {gridItems.map((item, index) => (
            <li key={item.id} className={`${expanded ? rowSpanClass(item.span) : ""} min-h-0`}>
              <button
                type="button"
                className="group relative h-full w-full overflow-hidden rounded-lg border border-stone-200/90 bg-stone-200 shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                onClick={() => setOpenIndex(index)}
              >
                <Image
                  src={item.src}
                  alt={altFor(item)}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover transition duration-300 group-hover:scale-[1.03]"
                />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/75 to-transparent px-2 pb-2 pt-8 text-left font-sans text-[10px] leading-snug text-parchment opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 sm:text-xs">
                  {altFor(item)}
                </span>
              </button>
            </li>
          ))}
          {showMoreTile ? (
            <li className="min-h-0">
              <button
                type="button"
                onClick={() => {
                  setExpanded(true);
                  setOpenIndex(GALLERY_PREVIEW_MAX);
                }}
                aria-label={copy.moreAria.replace("{count}", String(hiddenCount))}
                className="flex h-full min-h-[7.5rem] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-charcoal/25 bg-charcoal/[0.04] text-charcoal shadow-sm transition hover:border-gold/50 hover:bg-gold/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:min-h-[9rem] lg:min-h-[10rem]"
              >
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-charcoal/20 bg-white font-sans text-xl font-light text-charcoal shadow-sm"
                  aria-hidden
                >
                  +
                </span>
                <span className="font-sans text-[10px] font-semibold tracking-[0.12em] text-charcoal/80 uppercase">
                  {copy.more}
                </span>
                <span className="font-sans text-xs font-medium text-charcoal/55">+{hiddenCount}</span>
              </button>
            </li>
          ) : null}
        </ul>

        {expanded && hiddenCount > 0 ? (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="mt-4 font-sans text-[10px] font-semibold tracking-wide text-charcoal/55 uppercase underline decoration-gold/50 underline-offset-2 hover:text-charcoal"
          >
            {copy.collapse}
          </button>
        ) : null}

        <p className="mt-6 font-sans text-xs leading-relaxed text-charcoal/55">
          {copy.footnote.lead}
          <Link
            href={getStudioGoogleMapsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-charcoal/80 underline decoration-gold/60 underline-offset-2 transition hover:text-charcoal hover:decoration-gold"
          >
            {copy.footnote.address}
          </Link>
          {copy.footnote.mid}
          <Link
            href="/contact"
            className="font-medium text-charcoal/80 underline decoration-gold/60 underline-offset-2 transition hover:text-charcoal hover:decoration-gold"
          >
            {copy.footnote.visit}
          </Link>
          {copy.footnote.and}
          <Link
            href="/journeys"
            className="font-medium text-charcoal/80 underline decoration-gold/60 underline-offset-2 transition hover:text-charcoal hover:decoration-gold"
          >
            {copy.footnote.demo}
          </Link>
          .
        </p>
      </div>

      {active ? (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 sm:p-8" role="presentation">
          <button
            type="button"
            className="absolute inset-0 bg-charcoal/88 backdrop-blur-sm"
            aria-label={copy.close}
            onClick={close}
          />
          <StudioLightbox
            item={active}
            alt={altFor(active)}
            copy={{ close: copy.close, prev: copy.prev, next: copy.next }}
            onPrev={() => setOpenIndex((i) => (i === null ? null : (i - 1 + visible.length) % visible.length))}
            onNext={() => setOpenIndex((i) => (i === null ? null : (i + 1) % visible.length))}
            onClose={close}
          />
        </div>
      ) : null}
    </section>
  );
}

function FilterChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 font-sans text-[10px] font-semibold tracking-wide uppercase transition ${
        active
          ? "border-charcoal bg-charcoal text-parchment"
          : "border-stone-300 bg-white text-charcoal/75 hover:border-gold/60 hover:text-charcoal"
      }`}
    >
      {label}
    </button>
  );
}

function StudioLightbox({
  item,
  alt,
  copy,
  onPrev,
  onNext,
  onClose,
}: {
  item: StudioGalleryItem;
  alt: string;
  copy: { close: string; prev: string; next: string };
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  return (
    <figure
      className="relative z-[1] flex max-h-[min(88vh,52rem)] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-parchment/15 bg-charcoal shadow-2xl"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={(e) => e.stopPropagation()}
    >
      <LightboxClose onClose={onClose} closeLabel={copy.close} />
      <div className="relative min-h-[12rem] flex-1 bg-stone-900">
        <Image src={item.src} alt={alt} fill className="object-contain" sizes="(max-width: 896px) 100vw, 896px" priority />
      </div>
      <figcaption className="border-t border-parchment/10 px-4 py-3 font-sans text-sm text-parchment/90 sm:px-6">
        {alt}
      </figcaption>
      <nav className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center justify-between px-1 sm:px-2" aria-label={alt}>
        <button
          type="button"
          onClick={onPrev}
          className="pointer-events-auto rounded-full border border-parchment/20 bg-charcoal/75 px-3 py-2 font-sans text-lg text-parchment backdrop-blur hover:bg-charcoal"
          aria-label={copy.prev}
        >
          ‹
        </button>
        <button
          type="button"
          onClick={onNext}
          className="pointer-events-auto rounded-full border border-parchment/20 bg-charcoal/75 px-3 py-2 font-sans text-lg text-parchment backdrop-blur hover:bg-charcoal"
          aria-label={copy.next}
        >
          ›
        </button>
      </nav>
    </figure>
  );
}

function LightboxClose({ onClose, closeLabel }: { onClose: () => void; closeLabel: string }) {
  return (
    <div className="absolute right-2 top-2 z-10 sm:right-3 sm:top-3">
      <button
        type="button"
        onClick={onClose}
        className="rounded-md border border-parchment/25 bg-charcoal/80 px-3 py-1.5 font-sans text-[10px] font-semibold tracking-wide text-parchment uppercase backdrop-blur hover:bg-charcoal"
      >
        {closeLabel}
      </button>
    </div>
  );
}