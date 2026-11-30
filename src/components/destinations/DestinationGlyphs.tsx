const stroke = "stroke-current stroke-[1.35] fill-none";

export function MapPinGlyph({ className = "h-4 w-4 text-gold" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path
        className="fill-gold/20 stroke-gold"
        d="M16 4c-5.5 0-10 4.5-10 10 0 7.5 10 16 10 16s10-8.5 10-16c0-5.5-4.5-10-10-10z"
        strokeWidth="1.2"
      />
      <circle className="fill-charcoal stroke-gold" cx="16" cy="14" r="3.5" strokeWidth="1" />
    </svg>
  );
}

export function WeatherConditionGlyph({ code, className = "h-12 w-12 text-charcoal" }: { code: number; className?: string }) {
  const rainy = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
  const storm = code >= 95;
  const cloudy = (code >= 2 && code <= 3) || code === 45 || code === 48;
  const clear = code <= 1;

  if (storm) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <path className={stroke} d="M10 28h30a8 8 0 0 0 0-16 10 10 0 0 0-19 3 8 8 0 0 0-11 13z" strokeWidth="1.2" />
        <path className="stroke-gold" strokeWidth="1.4" d="M22 30l-2 7h3l-2 7 6-9h-4l3-5" />
      </svg>
    );
  }
  if (rainy) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <path className={stroke} d="M8 30h34a9 9 0 0 0 0-18 11 11 0 0 0-21 4 9 9 0 0 0-13 14z" strokeWidth="1.2" />
        <path className="stroke-gold/80" strokeWidth="1.2" d="M16 32v6M24 34v6M32 32v6" strokeLinecap="round" />
      </svg>
    );
  }
  if (cloudy) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle className="fill-gold/20 stroke-gold/60" cx="18" cy="16" r="5" strokeWidth="1" />
        <path className={stroke} d="M10 32h30a10 10 0 0 0 0-20 9 9 0 0 0-17 3 10 10 0 0 0-13 17z" strokeWidth="1.2" />
      </svg>
    );
  }
  if (clear) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden>
        <circle className="fill-gold/15 stroke-gold" cx="24" cy="24" r="9" strokeWidth="1.2" />
        <path className="stroke-gold/70" strokeWidth="1.2" strokeLinecap="round" d="M24 8v4M24 36v4M8 24h4M36 24h4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path className={stroke} d="M8 30h34a9 9 0 0 0 0-18 11 11 0 0 0-21 4 9 9 0 0 0-13 14z" strokeWidth="1.2" />
    </svg>
  );
}

export function SeasonTipGlyph({ id, className = "h-11 w-11 text-charcoal" }: { id: string; className?: string }) {
  switch (id) {
    case "dry":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <circle className="fill-gold/15 stroke-gold" cx="24" cy="20" r="8" strokeWidth="1.2" />
          <path className="stroke-gold/60" strokeWidth="1.2" strokeLinecap="round" d="M24 6v4M24 34v4M10 20h4M34 20h4" />
          <path className={stroke} d="M14 38h20" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case "wet":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <path className={stroke} d="M8 26h34a9 9 0 0 0 0-18 11 11 0 0 0-21 4 9 9 0 0 0-13 14z" strokeWidth="1.2" />
          <path className="stroke-gold" strokeWidth="1.2" d="M18 30v8M26 32v8M34 30v8" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <rect className="fill-gold/10 stroke-gold/50" x="12" y="14" width="24" height="26" rx="3" strokeWidth="1.2" />
          <path className={stroke} d="M18 14v-4h12v4M22 24h8M22 30h6" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
  }
}

export type TravelerInsightGlyphId = "traffic" | "mosque" | "language" | "gratitude" | "rain";

export function travelerInsightGlyphId(title: string): TravelerInsightGlyphId {
  const t = title.toLowerCase();
  if (/rush|sibuk|traffic/.test(t)) return "traffic";
  if (/friday|jumat|mosque|masjid/.test(t)) return "mosque";
  if (/language|bahasa/.test(t)) return "language";
  if (/tip|gratuity/.test(t)) return "gratitude";
  return "rain";
}

export function TravelerInsightGlyph({
  id,
  className = "h-10 w-10 shrink-0 text-charcoal",
}: {
  id: TravelerInsightGlyphId;
  className?: string;
}) {
  switch (id) {
    case "traffic":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <path className={stroke} d="M8 36h32M14 28V16h6l4 8h10v12" strokeWidth="1.2" strokeLinejoin="round" />
          <circle className="fill-charcoal/70" cx="16" cy="36" r="2.5" />
          <circle className="fill-charcoal/70" cx="34" cy="36" r="2.5" />
        </svg>
      );
    case "mosque":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <path className={stroke} d="M24 8v32M12 40h24" strokeWidth="1.2" strokeLinecap="round" />
          <path className="fill-gold/12 stroke-gold/55" d="M8 24h32L24 14z" strokeWidth="1.1" />
          <circle className="fill-gold/25 stroke-gold" cx="24" cy="10" r="3" strokeWidth="1" />
        </svg>
      );
    case "language":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <circle className={stroke} cx="24" cy="24" r="14" strokeWidth="1.2" />
          <path className={stroke} d="M10 24h28M24 10c4 5 6 11 6 14s-2 9-6 14" strokeWidth="1.2" />
        </svg>
      );
    case "gratitude":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <path className="fill-gold/15 stroke-gold" d="M24 8l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z" strokeWidth="1.1" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <path className={stroke} d="M12 28h26a7 7 0 0 0 0-14 8 8 0 0 0-15 2 7 7 0 0 0-11 12z" strokeWidth="1.2" />
          <path className="stroke-gold/75" strokeWidth="1.2" d="M20 30v6M28 32v6" strokeLinecap="round" />
        </svg>
      );
  }
}

export function GlobeTimeGlyph({ className = "h-8 w-8 text-gold/80" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <circle className={stroke} cx="24" cy="24" r="16" strokeWidth="1.2" />
      <path className={stroke} d="M8 24h32M24 8c5 6 7 12 7 16s-2 10-7 16" strokeWidth="1.2" />
    </svg>
  );
}

export function StatGlyph({
  kind,
  className = "h-7 w-7 text-gold",
}: {
  kind: "humidity" | "wind" | "rain";
  className?: string;
}) {
  switch (kind) {
    case "humidity":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <path
            className="fill-gold/15 stroke-gold"
            d="M16 4c-4 7-10 12-10 18a10 10 0 0 0 20 0c0-6-6-11-10-18z"
            strokeWidth="1.2"
          />
        </svg>
      );
    case "wind":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <path className="stroke-gold" strokeWidth="1.3" strokeLinecap="round" d="M6 10h16a4 4 0 1 0-4-4M6 22h20" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
          <path className={stroke} d="M6 20h22a6 6 0 0 0 0-12 7 7 0 0 0-13 2 6 6 0 0 0-9 10z" strokeWidth="1.1" />
        </svg>
      );
  }
}