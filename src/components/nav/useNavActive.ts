"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import type { SiteNavItem } from "@/components/nav/SiteNavLink";
import { useScrollSpy } from "@/components/nav/useScrollSpy";

const HOME_SECTIONS = [
  "popular-tours",
  "destinations",
  "why-choose-us",
  "about",
  "journals",
  "itinerary",
] as const;

function pathMatches(pathname: string, href: string): boolean {
  const path = href.split("#")[0];
  if (!path || path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function useNavActive(nav: readonly SiteNavItem[]) {
  const pathname = usePathname();
  const spyId = useScrollSpy(pathname === "/" ? HOME_SECTIONS : []);

  return useMemo(() => {
    function isActive(item: SiteNavItem): boolean {
      if (pathMatches(pathname, item.href)) return true;
      if (pathname === "/" && item.homeSection && spyId === item.homeSection) return true;
      return false;
    }
    return { isActive, pathname };
  }, [nav, pathname, spyId]);
}