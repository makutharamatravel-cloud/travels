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
} as const;

export type BrandLogoVariant = "mark" | "full";