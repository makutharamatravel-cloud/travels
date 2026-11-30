"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { SiteNavLink, type SiteNavItem } from "@/components/nav/SiteNavLink";
import { useNavActive } from "@/components/nav/useNavActive";
import { SiteSearchOverlay } from "@/components/tours/SiteSearchOverlay";
import { TourSearchBar } from "@/components/tours/TourSearchBar";
type Props = {
  variant?: "default" | "cinema";
  nav: readonly SiteNavItem[];
  ctaNav: string;
  ctaNavShort: string;
  searchLabels: React.ComponentProps<typeof TourSearchBar>["labels"];
  menuLabel: string;
  searchToggle: string;
  searchClose: string;
  searchPlaceholder: string;
  searchAdvanced: string;
  browseJourneys: string;
  utilitiesSlot?: ReactNode;
};

export function HeaderClient({
  variant = "default",
  nav,
  ctaNav,
  ctaNavShort,
  searchLabels,
  menuLabel,
  searchToggle,
  searchClose,
  searchPlaceholder,
  searchAdvanced,
  browseJourneys,
  utilitiesSlot,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { isActive } = useNavActive(nav);

  function openSearch() {
    setMenuOpen(false);
    setSearchOpen(true);
  }

  function closeSearch() {
    setSearchOpen(false);
  }

  const cinema = variant === "cinema";
  const searchBtnClass = cinema
    ? "flex items-center justify-center rounded-full border border-white/30 bg-white/15 font-sans text-parchment shadow-sm backdrop-blur-sm transition-colors hover:border-white/45 hover:bg-white/22"
    : "flex items-center justify-center rounded-full border border-stone-300 bg-white font-sans text-charcoal shadow-sm transition-colors hover:border-charcoal/35 hover:bg-stone-50";

  return (
    <>
      <div className="flex items-center gap-1.5 lg:hidden">
        <button
          type="button"
          onClick={openSearch}
          className={`${searchBtnClass} h-9 w-9 text-base`}
          aria-label={searchToggle}
        >
          ⌕
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className={
            cinema
              ? "h-9 border border-white/30 bg-white/15 px-3 font-sans text-[10px] font-semibold tracking-[0.12em] text-parchment uppercase backdrop-blur-sm"
              : "h-9 border border-stone-300 bg-white px-3 font-sans text-[10px] font-semibold tracking-[0.12em] text-charcoal uppercase"
          }
          aria-expanded={menuOpen}
        >
          {menuLabel}
        </button>
        <Link
          href="/journeys"
          className={
            cinema
              ? "h-9 border border-gold/80 bg-gold px-3 py-2 font-sans text-[9px] font-semibold tracking-[0.1em] text-charcoal uppercase"
              : "h-9 border border-charcoal bg-charcoal px-3 py-2 font-sans text-[9px] font-semibold tracking-[0.1em] text-parchment uppercase"
          }
        >
          {ctaNavShort}
        </Link>
      </div>

      {menuOpen ? (
        <nav
          className="absolute inset-x-0 top-full z-40 border-b border-stone-200 bg-parchment px-6 py-4 shadow-lg lg:hidden"
          aria-label="Mobile"
        >
          <ul className="space-y-3">
            {nav.map((item) => (
              <li key={item.href}>
                <SiteNavLink
                  item={item}
                  active={isActive(item)}
                  variant="mobile"
                  onNavigate={() => setMenuOpen(false)}
                />
              </li>
            ))}
          </ul>
          {utilitiesSlot ? (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-stone-200 pt-4">
              {utilitiesSlot}
            </div>
          ) : null}
        </nav>
      ) : null}

      <SiteSearchOverlay
        open={searchOpen}
        onClose={closeSearch}
        placeholder={searchPlaceholder}
        closeLabel={searchClose}
        advancedLabel={searchAdvanced}
        browseJourneysLabel={browseJourneys}
        tourSearchLabels={searchLabels}
        utilities={utilitiesSlot}
      />

      <button
        type="button"
        onClick={openSearch}
        className={`${searchBtnClass} hidden h-9 gap-2 px-3.5 text-[10px] font-semibold tracking-[0.14em] uppercase lg:inline-flex`}
        aria-label={searchToggle}
      >
        <span className="text-base leading-none" aria-hidden>
          ⌕
        </span>
        <span className="hidden xl:inline">{searchToggle}</span>
      </button>
    </>
  );
}