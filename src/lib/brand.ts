/** Official Makutharama Travel brand assets in /public/brand */
export const brandAssets = {
  mark: {
    src: "/brand/makutharama-mark.png",
    width: 914,
    height: 729,
    alt: "Makutharama Travel",
  },
  full: {
    src: "/brand/makutharama-travel-logo.png",
    width: 865,
    height: 883,
    alt: "Makutharama Travel",
  },
  tripadvisor: {
    src: "/brand/badge-tripadvisor-number1.png",
    width: 312,
    height: 242,
    alt: "Number 1 Jakarta tour operator on Tripadvisor",
  },
  travelers10k: {
    src: "/brand/badge-10k-travelers.png",
    width: 288,
    height: 182,
    alt: "10,000+ travelers served",
  },
} as const;

/** OTA / marketplace wordmarks for footer (light assets on dark footer). */
export const partnerPlatforms = [
  {
    id: "tripadvisor",
    href: "https://www.tripadvisor.com/",
    src: "/brand/partner-tripadvisor.svg",
    width: 140,
    height: 32,
    alt: "Tripadvisor",
  },
  {
    id: "getyourguide",
    href: "https://www.getyourguide.com/",
    src: "/brand/partner-getyourguide.svg",
    width: 156,
    height: 32,
    alt: "GetYourGuide",
  },
  {
    id: "viator",
    href: "https://www.viator.com/",
    src: "/brand/partner-viator.svg",
    width: 100,
    height: 32,
    alt: "Viator",
  },
] as const;

export type BrandLogoVariant = "mark" | "full";