/** Simplified kulit-style outlines — paired with photos in /public/wayang/ */
export const WAYANG_OUTLINE_SLUGS = [
  "semar",
  "arjuna",
  "hanoman",
  "garuda",
] as const;

export type WayangOutlineSlug = (typeof WAYANG_OUTLINE_SLUGS)[number];

export function isWayangOutlineSlug(slug: string): slug is WayangOutlineSlug {
  return (WAYANG_OUTLINE_SLUGS as readonly string[]).includes(slug);
}

export const wayangOutlineViewBox = "0 0 100 220";

type OutlineStroke = {
  d: string;
  width?: number;
  fill?: string;
  delayClass?: string;
};

export const wayangOutlineStrokes: Record<WayangOutlineSlug, OutlineStroke[]> = {
  semar: [
    {
      d: "M32 28 Q50 12 68 28 L64 44 Q50 38 36 44 Z",
      delayClass: "laora-stroke-delay-1",
    },
  {
    d: "M38 46 Q50 62 62 46 Q50 40 38 46",
    delayClass: "laora-stroke-delay-2",
  },
  {
    d: "M28 58 Q50 78 72 58 L76 118 Q50 128 24 118 Z",
    width: 1.1,
    delayClass: "laora-stroke-delay-2",
  },
  {
    d: "M24 70 Q6 88 10 108",
    delayClass: "laora-stroke-delay-3",
  },
  {
    d: "M76 70 Q94 88 90 108",
    delayClass: "laora-stroke-delay-3",
  },
  {
    d: "M36 118 L32 196 M64 118 L68 196",
    delayClass: "laora-stroke-delay-4",
  },
  ],
  arjuna: [
    {
      d: "M50 6 L56 22 M44 22 L50 6 L56 22 M38 24 L50 8 L62 24",
      width: 1,
      delayClass: "laora-stroke-delay-1",
    },
    {
      d: "M42 26 L50 14 L58 26 L54 48 Q50 44 46 48 Z",
      delayClass: "laora-stroke-delay-1",
    },
    {
      d: "M40 50 Q50 66 60 50 Q50 44 40 50",
      delayClass: "laora-stroke-delay-2",
    },
    {
      d: "M34 62 Q50 82 66 62 L70 130 Q50 140 30 130 Z",
      width: 1.1,
      delayClass: "laora-stroke-delay-2",
    },
    {
      d: "M28 75 Q12 95 16 118",
      delayClass: "laora-stroke-delay-3",
    },
    {
      d: "M72 75 Q88 95 84 118",
      delayClass: "laora-stroke-delay-3",
    },
    {
      d: "M38 130 L34 210 M62 130 L66 210",
      delayClass: "laora-stroke-delay-4",
    },
  ],
  hanoman: [
    {
      d: "M38 24 Q50 10 62 24 L58 42 Q50 36 42 42 Z",
      delayClass: "laora-stroke-delay-1",
    },
    {
      d: "M40 44 Q50 58 60 44",
      delayClass: "laora-stroke-delay-2",
    },
    {
      d: "M30 58 Q50 76 70 58 L74 122 Q50 132 26 122 Z",
      delayClass: "laora-stroke-delay-2",
    },
    {
      d: "M74 95 Q92 110 96 85 Q100 70 88 62",
      width: 1,
      delayClass: "laora-stroke-delay-3",
    },
    {
      d: "M26 74 Q10 92 14 112",
      delayClass: "laora-stroke-delay-3",
    },
    {
      d: "M38 122 L34 200 M62 122 L66 200",
      delayClass: "laora-stroke-delay-4",
    },
  ],
  garuda: [
    {
      d: "M50 18 Q58 8 66 18 L62 36 Q50 32 38 36 Z",
      delayClass: "laora-stroke-delay-1",
    },
    {
      d: "M42 38 Q50 52 58 38",
      delayClass: "laora-stroke-delay-2",
    },
    {
      d: "M50 52 L50 100",
      delayClass: "laora-stroke-delay-2",
    },
    {
      d: "M50 62 Q20 72 8 95 Q6 110 22 108",
      width: 1.1,
      delayClass: "laora-stroke-delay-3",
    },
    {
      d: "M50 62 Q80 72 92 95 Q94 110 78 108",
      width: 1.1,
      delayClass: "laora-stroke-delay-3",
    },
    {
      d: "M42 100 Q50 140 58 100 L54 168 Q50 176 46 168 Z",
      delayClass: "laora-stroke-delay-4",
    },
    {
      d: "M40 168 L36 208 M60 168 L64 208",
      delayClass: "laora-stroke-delay-4",
    },
  ],
};