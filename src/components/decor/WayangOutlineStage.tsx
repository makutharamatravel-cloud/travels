"use client";

import { useEffect, useState } from "react";
import {
  WAYANG_OUTLINE_SLUGS,
  type WayangOutlineSlug,
} from "@/lib/wayang-outlines";
import { WayangOutlineFigure } from "@/components/decor/WayangOutlineFigure";

type Props = {
  className?: string;
  intervalMs?: number;
};

export function WayangOutlineStage({ className = "", intervalMs = 5500 }: Props) {
  const [index, setIndex] = useState(0);
  const slug: WayangOutlineSlug = WAYANG_OUTLINE_SLUGS[index]!;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % WAYANG_OUTLINE_SLUGS.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return (
    <div
      className={`relative aspect-[4/5] w-full overflow-hidden rounded-sm ring-1 ring-gold/25 ${className}`}
    >
      <WayangOutlineFigure
        key={`${slug}-${index}`}
        slug={slug}
        animate
        className="h-full w-full"
      />
      <div className="pointer-events-none absolute top-3 right-3 flex gap-1.5">
        {WAYANG_OUTLINE_SLUGS.map((s, i) => (
          <span
            key={s}
            className={`h-1.5 w-1.5 rounded-full transition-colors ${
              i === index ? "bg-gold" : "bg-charcoal/25"
            }`}
          />
        ))}
      </div>
    </div>
  );
}