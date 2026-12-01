"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { scrollToSection } from "@/lib/nav/scroll-to-section";

export type SiteNavItem = Readonly<{
  label: string;
  href: string;
  homeSection?: string;
}>;

const linkBase =
  "font-sans font-medium uppercase transition-colors";

function linkDesktopTone(tone: "dark" | "light") {
  return tone === "light"
    ? `${linkBase} text-[10px] tracking-[0.18em] text-parchment/80 hover:text-parchment`
    : `${linkBase} text-[10px] tracking-[0.18em] text-charcoal/80 hover:text-charcoal`;
}

function linkBarTone(tone: "dark" | "light") {
  return tone === "light"
    ? `${linkBase} text-[11px] tracking-[0.14em] text-parchment/82 hover:text-parchment`
    : `${linkBase} text-[11px] tracking-[0.14em] text-charcoal/75 hover:text-charcoal`;
}

const linkMobile =
  "block rounded-md py-2.5 font-sans text-sm font-medium tracking-[0.1em] text-charcoal uppercase hover:bg-stone-100";

type Props = {
  item: SiteNavItem;
  active: boolean;
  variant?: "desktop" | "mobile" | "bar";
  tone?: "dark" | "light";
  onNavigate?: () => void;
};

function linkClassForVariant(
  variant: Props["variant"],
  tone: NonNullable<Props["tone"]>,
): string {
  if (variant === "mobile") return linkMobile;
  if (variant === "bar") return linkBarTone(tone);
  return linkDesktopTone(tone);
}

function activeClass(tone: NonNullable<Props["tone"]>): string {
  return tone === "light"
    ? "text-parchment border-b border-gold pb-0.5"
    : "text-charcoal border-b border-gold pb-0.5";
}

function isSamePageSection(pathname: string, item: SiteNavItem): boolean {
  if (item.homeSection && pathname === "/") return true;
  if (item.href.includes("#")) {
    const [path] = item.href.split("#");
    const base = path || "/";
    return base === pathname || (base === "/" && pathname === "/");
  }
  return false;
}

function sectionIdFromHref(href: string): string | null {
  const hash = href.includes("#") ? href.split("#")[1] : "";
  return hash || null;
}

export function SiteNavLink({
  item,
  active,
  variant = "desktop",
  tone = "dark",
  onNavigate,
}: Props) {
  const pathname = usePathname();

  function handleInPageClick(event: MouseEvent<HTMLAnchorElement>, sectionId: string) {
    event.preventDefault();
    scrollToSection(sectionId);
    onNavigate?.();
    window.history.replaceState(null, "", `#${sectionId}`);
  }

  const hrefPath = (item.href.split("#")[0] || "/").trim();
  const scrollOnHomeOnly =
    item.homeSection &&
    pathname === "/" &&
    (hrefPath === "/" || hrefPath === "");

  if (scrollOnHomeOnly) {
    const className = [linkClassForVariant(variant, tone), active ? activeClass(tone) : ""].join(
      " ",
    );

    return (
      <a
        href={`#${item.homeSection}`}
        className={className}
        onClick={(e) => handleInPageClick(e, item.homeSection!)}
        aria-current={active ? "true" : undefined}
      >
        {item.label}
      </a>
    );
  }

  const hashId = sectionIdFromHref(item.href);
  if (hashId && (pathname === "/" || isSamePageSection(pathname, item))) {
    const className = [linkClassForVariant(variant, tone), active ? activeClass(tone) : ""].join(
      " ",
    );

    return (
      <a
        href={`#${hashId}`}
        className={className}
        onClick={(e) => handleInPageClick(e, hashId)}
        aria-current={active ? "true" : undefined}
      >
        {item.label}
      </a>
    );
  }

  const className = [linkClassForVariant(variant, tone), active ? activeClass(tone) : ""].join(" ");

  return (
    <Link
      href={item.href}
      className={className}
      onClick={() => onNavigate?.()}
      aria-current={active ? "page" : undefined}
    >
      {item.label}
    </Link>
  );
}