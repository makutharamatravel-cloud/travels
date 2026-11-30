"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { scrollToSectionFromHash } from "@/lib/nav/scroll-to-section";

/** Scrolls to hash target after client navigation (e.g. /#popular-tours). */
export function HashScrollOnLoad() {
  const pathname = usePathname();

  useEffect(() => {
    if (!window.location.hash) return;
    scrollToSectionFromHash();
  }, [pathname]);

  return null;
}