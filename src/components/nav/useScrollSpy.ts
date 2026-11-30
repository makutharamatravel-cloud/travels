"use client";

import { useEffect, useState } from "react";

const HEADER_SELECTOR = "[data-site-header]";

/**
 * Returns the id of the section that should be considered "active" while scrolling.
 */
export function useScrollSpy(sectionIds: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (sectionIds.length === 0) return;

    const headerOffset = () =>
      (document.querySelector(HEADER_SELECTOR)?.getBoundingClientRect().height ?? 80) + 24;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target.id) {
          setActive(visible[0].target.id);
          return;
        }

        const scrollY = window.scrollY;
        let current: string | null = null;
        for (const id of sectionIds) {
          const el = document.getElementById(id);
          if (!el) continue;
          if (el.offsetTop - headerOffset() <= scrollY + 4) current = id;
        }
        setActive(current);
      },
      {
        root: null,
        rootMargin: `-${headerOffset()}px 0px -55% 0px`,
        threshold: [0, 0.15, 0.35, 0.6],
      },
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    const onResize = () => {
      observer.disconnect();
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      }
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      window.removeEventListener("resize", onResize);
      observer.disconnect();
    };
  }, [sectionIds]);

  return active;
}