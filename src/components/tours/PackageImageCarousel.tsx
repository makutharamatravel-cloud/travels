"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type Props = {
  images: string[];
};

const AUTOPLAY_MS = 4000;

export function PackageImageCarousel({ images }: Props) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = images.length;
  const safe = count === 0 ? 0 : ((index % count) + count) % count;
  const src = images[safe] ?? "";
  const multiple = count > 1;

  useEffect(() => {
    if (!multiple || paused) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [multiple, paused, count, safe]);

  function go(delta: number) {
    setIndex((current) => (current + delta + count) % count);
  }

  if (!src) return null;

  return (
    <div
      className="absolute inset-0"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setPaused(false);
      }}
      onPointerDown={(event) => {
        if (!multiple || event.button !== 0) return;
        if ((event.target as HTMLElement).closest("button")) return;
        const startX = event.clientX;
        const target = event.currentTarget;
        function finish(end: PointerEvent) {
          target.releasePointerCapture?.(end.pointerId);
          const delta = end.clientX - startX;
          if (delta > 48) go(-1);
          else if (delta < -48) go(1);
        }
        target.setPointerCapture?.(event.pointerId);
        target.addEventListener("pointerup", finish, { once: true });
      }}
    >
      <Image
        key={src}
        src={src}
        alt=""
        fill
        priority={safe === 0}
        className="object-cover"
        sizes="100vw"
        unoptimized={src.startsWith("http")}
      />
      {multiple ? (
        <>
          <button
            type="button"
            className="absolute top-16 left-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-gold/70 bg-charcoal/55 font-sans text-lg text-parchment backdrop-blur-sm transition hover:bg-charcoal/80"
            onClick={(event) => {
              event.stopPropagation();
              go(-1);
            }}
            aria-label="Foto sebelumnya"
          >
            ‹
          </button>
          <button
            type="button"
            className="absolute top-16 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-gold/70 bg-charcoal/55 font-sans text-lg text-parchment backdrop-blur-sm transition hover:bg-charcoal/80"
            onClick={(event) => {
              event.stopPropagation();
              go(1);
            }}
            aria-label="Foto berikutnya"
          >
            ›
          </button>
          <p className="absolute top-4 right-4 z-20 rounded-full border border-gold/50 bg-charcoal/55 px-2.5 py-1 font-sans text-[10px] tracking-[0.14em] text-parchment uppercase backdrop-blur-sm">
            {safe + 1} / {count}
          </p>
        </>
      ) : null}
    </div>
  );
}
