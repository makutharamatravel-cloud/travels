const HEADER_SELECTOR = "[data-site-header]";
const EXTRA_GAP = 8;

let scrollGeneration = 0;

export function getHeaderOffset(): number {
  const header = document.querySelector(HEADER_SELECTOR);
  return (header?.getBoundingClientRect().height ?? 80) + EXTRA_GAP;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Smooth (or instant) scroll to an in-page section, accounting for sticky header. */
export function scrollToSection(id: string): boolean {
  const el = document.getElementById(id);
  if (!el) return false;

  const generation = ++scrollGeneration;
  const top = el.getBoundingClientRect().top + window.scrollY - getHeaderOffset();
  const behavior = prefersReducedMotion() ? "auto" : "smooth";

  window.scrollTo({ top: Math.max(0, top), behavior });

  if (behavior === "auto" && generation === scrollGeneration) {
    el.focus({ preventScroll: true });
  }

  return true;
}

export function scrollToSectionFromHash(): void {
  const id = window.location.hash.replace(/^#/, "");
  if (!id) return;
  requestAnimationFrame(() => {
    scrollToSection(id);
  });
}