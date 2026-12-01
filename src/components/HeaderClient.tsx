"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { HeaderMobileMenuIcon } from "@/components/HeaderMobileMenuIcon";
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
  mobilePrefsSlot?: ReactNode;
  utilitiesSlot?: ReactNode;
};

export function HeaderClient({
  variant = "default",
  nav,
  ctaNavShort,
  searchLabels,
  menuLabel,
  searchToggle,
  searchClose,
  searchPlaceholder,
  searchAdvanced,
  browseJourneys,
  mobilePrefsSlot,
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

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const cinema = variant === "cinema";
  const mobileShell = cinema
    ? "inline-flex h-9 shrink-0 items-center justify-center rounded-md border border-white/30 bg-white/15 font-sans text-parchment shadow-sm backdrop-blur-sm transition-colors hover:border-white/45 hover:bg-white/22"
    : "inline-flex h-9 shrink-0 items-center justify-center rounded-md border border-stone-300 bg-white font-sans text-charcoal shadow-sm transition-colors hover:border-charcoal/35 hover:bg-stone-50";
  const desktopSearchBtn = cinema
    ? "inline-flex shrink-0 items-center justify-center rounded-md border border-white/30 bg-white/15 font-sans text-parchment shadow-sm backdrop-blur-sm transition-colors hover:border-white/45 hover:bg-white/22"
    : "inline-flex shrink-0 items-center justify-center rounded-md border border-stone-300 bg-white font-sans text-charcoal shadow-sm transition-colors hover:border-charcoal/35 hover:bg-stone-50";
  const mobileCta = cinema
    ? "inline-flex h-9 shrink-0 items-center justify-center rounded-md border border-gold/80 bg-gold px-2.5 font-sans text-[10px] font-semibold tracking-[0.1em] text-charcoal uppercase"
    : "inline-flex h-9 shrink-0 items-center justify-center rounded-md border border-charcoal bg-charcoal px-2.5 font-sans text-[10px] font-semibold tracking-[0.1em] text-parchment uppercase";

  return (
    <>
      <div className="flex items-center gap-1.5 lg:hidden">
        {mobilePrefsSlot}
        <button
          type="button"
          onClick={openSearch}
          className={`${mobileShell} w-9 text-base leading-none`}
          aria-label={searchToggle}
        >
          ⌕
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className={`${mobileShell} gap-1.5 px-2.5 text-[10px] font-semibold tracking-[0.08em] uppercase`}
          aria-expanded={menuOpen}
          aria-controls="site-mobile-nav"
        >
          <HeaderMobileMenuIcon open={menuOpen} />
          <span className="hidden min-[380px]:inline">{menuLabel}</span>
        </button>
        <Link href="/journeys" className={`${mobileCta} max-[400px]:hidden`}>
          {ctaNavShort}
        </Link>
      </div>

      <button
        type="button"
        onClick={openSearch}
        className={`${desktopSearchBtn} max-lg:hidden h-9 gap-2 px-3.5 text-[10px] font-semibold tracking-[0.14em] uppercase`}
        aria-label={searchToggle}
      >
        <span className="text-base leading-none" aria-hidden>
          ⌕
        </span>
        <span className="hidden xl:inline">{searchToggle}</span>
      </button>

      {menuOpen ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-[65] bg-charcoal/35 lg:hidden"
            aria-label={searchClose}
            onClick={() => setMenuOpen(false)}
          />
          <nav
            id="site-mobile-nav"
            className="fixed inset-x-0 top-[var(--site-header-offset,5.75rem)] z-[70] max-h-[calc(100dvh-var(--site-header-offset,5.75rem))] overflow-y-auto border-b border-stone-200 bg-parchment px-4 py-4 shadow-lg sm:px-6 lg:hidden"
            aria-label="Mobile"
          >
            <p className="font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal/45 uppercase">{menuLabel}</p>
            <ul className="mt-3 space-y-1">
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
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-stone-200 pt-4 min-[420px]:hidden">
                {utilitiesSlot}
              </div>
            ) : null}
            <Link
              href="/journeys"
              onClick={() => setMenuOpen(false)}
              className={
                cinema
                  ? "mt-4 inline-flex h-10 w-full items-center justify-center border border-gold/80 bg-gold font-sans text-[10px] font-semibold tracking-[0.12em] text-charcoal uppercase min-[400px]:hidden"
                  : "mt-4 inline-flex h-10 w-full items-center justify-center border border-charcoal bg-charcoal font-sans text-[10px] font-semibold tracking-[0.12em] text-parchment uppercase min-[400px]:hidden"
              }
            >
              {ctaNavShort}
            </Link>
          </nav>
        </>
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
    </>
  );
}