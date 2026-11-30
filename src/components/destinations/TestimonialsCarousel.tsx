"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CityTestimonial } from "@/lib/destinations/city-profile-types";

function TestimonialCard({ t, active }: { t: CityTestimonial; active: boolean }) {
  return (
    <li
      className={`flex min-h-full shrink-0 snap-center flex-col rounded-xl border bg-parchment/40 p-4 transition-shadow duration-500 ${
        active ? "border-gold/70 shadow-md ring-1 ring-gold/30" : "border-stone-200"
      } w-[min(100%,22rem)] sm:w-[calc(50%-0.375rem)] lg:w-[calc(33.333%-0.5rem)]`}
    >
      <p className="laora-dest-body flex-1">“{t.quote}”</p>
      <p className="laora-dest-body mt-3 border-t border-stone-200/80 pt-2.5">
        <span className="font-semibold text-charcoal">{t.name}</span>
        <span className="text-charcoal/55"> · {t.place}</span>
      </p>
    </li>
  );
}

export function TestimonialsCarousel({ items }: { items: CityTestimonial[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const pausedRef = useRef(false);
  const inViewRef = useRef(false);
  const count = items.length;

  const scrollToIndex = useCallback((index: number) => {
    const el = scrollerRef.current;
    if (!el || count === 0) return;
    const safe = ((index % count) + count) % count;
    const card = el.children[safe] as HTMLElement | undefined;
    if (!card) return;
    const target =
      card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2;
    el.scrollTo({
      left: Math.max(0, target),
      behavior: "smooth",
    });
    setActive(safe);
  }, [count]);

  const go = useCallback(
    (delta: number) => {
      scrollToIndex(active + delta);
    },
    [active, scrollToIndex],
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry?.isIntersecting ?? false;
      },
      { root: null, threshold: 0.25 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (count <= 1) return;
    const id = window.setInterval(() => {
      if (pausedRef.current || !inViewRef.current) return;
      scrollToIndex(active + 1);
    }, 5500);
    return () => window.clearInterval(id);
  }, [active, count, scrollToIndex]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || count === 0) return;

    const onScroll = () => {
      const center = el.scrollLeft + el.clientWidth / 2;
      let best = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      for (let i = 0; i < el.children.length; i++) {
        const child = el.children[i] as HTMLElement;
        const childCenter = child.offsetLeft + child.offsetWidth / 2;
        const dist = Math.abs(childCenter - center);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      setActive(best);
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [count]);

  if (count === 0) return null;

  return (
    <div
      ref={rootRef}
      className="relative mt-6"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onFocusCapture={() => {
        pausedRef.current = true;
      }}
      onBlurCapture={() => {
        pausedRef.current = false;
      }}
    >
      <div className="relative">
        <ul
          ref={scrollerRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Testimoni tamu"
        >
          {items.map((t, i) => (
            <TestimonialCard key={`${t.name}-${i}`} t={t} active={i === active} />
          ))}
        </ul>

        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-0 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/95 text-lg text-charcoal shadow-sm transition hover:border-gold hover:text-charcoal sm:flex"
              aria-label="Testimoni sebelumnya"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-0 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/95 text-lg text-charcoal shadow-sm transition hover:border-gold hover:text-charcoal sm:flex"
              aria-label="Testimoni berikutnya"
            >
              ›
            </button>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <div className="mt-4 flex justify-center gap-2">
          {items.map((t, i) => (
            <button
              key={`dot-${t.name}-${i}`}
              type="button"
              onClick={() => scrollToIndex(i)}
              aria-label={`Ke testimoni ${i + 1}`}
              aria-current={i === active}
              className={`h-2 rounded-full transition-all ${
                i === active ? "w-6 bg-gold" : "w-2 bg-stone-300 hover:bg-stone-400"
              }`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}