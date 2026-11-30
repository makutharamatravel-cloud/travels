export type WhyChooseIconId = "effortless" | "secure" | "guide" | "craft";

const shared = "stroke-current stroke-[1.35] fill-none";

export function WhyChoosePillarIcon({
  id,
  className = "h-12 w-12",
}: {
  id: WhyChooseIconId;
  className?: string;
}) {
  switch (id) {
    case "effortless":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <path className={shared} d="M8 34h32M14 34V22a10 10 0 0 1 20 0v12" />
          <path className={shared} d="M18 22v-4a6 6 0 0 1 12 0v4" />
          <circle className="fill-gold/25 stroke-gold" cx="38" cy="14" r="6" strokeWidth="1.2" />
          <path className="stroke-gold" strokeWidth="1.2" d="M36 14h4M38 12v4" />
        </svg>
      );
    case "secure":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <path
            className={shared}
            d="M24 6L10 12v12c0 9.5 6 16.5 14 18 8-1.5 14-8.5 14-18V12L24 6z"
          />
          <path className={shared} d="M18 24l5 5 9-11" strokeWidth="1.6" />
          <rect className="fill-gold/20 stroke-gold" x="30" y="8" width="10" height="7" rx="1" strokeWidth="1" />
          <path className="stroke-gold" strokeWidth="1" d="M32 11h6" />
        </svg>
      );
    case "guide":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <circle className={shared} cx="24" cy="14" r="6" />
          <path className={shared} d="M14 38c0-6 4.5-10 10-10s10 4 10 10" />
          <path
            className={shared}
            d="M30 20c5 2 8 6 8 11M10 20c-5 2-8 6-8 11"
            opacity="0.45"
          />
          <circle className="fill-gold/30 stroke-gold" cx="38" cy="36" r="5" strokeWidth="1.1" />
          <path className="stroke-gold" strokeWidth="1.1" d="M38 34v4M36 36h4" />
        </svg>
      );
    case "craft":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <path
            className={shared}
            d="M24 8c-8 0-12 6-12 14 0 6 3 10 8 12v6h8v-6c5-2 8-6 8-12 0-8-4-14-12-14z"
          />
          <path className={shared} d="M20 40h8" />
          <circle className="fill-gold stroke-gold" cx="24" cy="22" r="3" strokeWidth="1" />
          <path className="stroke-gold/70" strokeWidth="1" d="M16 18l-4-3M32 18l4-3" />
        </svg>
      );
    default:
      return null;
  }
}