export type TransportIconKind = "rail" | "brt" | "app" | "taxi" | "commuter";

const stroke = "stroke-current stroke-[1.35] fill-none";

export function transportIconKind(title: string): TransportIconKind {
  const t = title.toLowerCase();
  if (/mrt/.test(t)) return "rail";
  if (/krl|commuter|kereta/.test(t)) return "commuter";
  if (/transjakarta|brt|^trans/.test(t)) return "brt";
  if (/grab|gojek/.test(t)) return "app";
  if (/taxi|blue bird/.test(t)) return "taxi";
  return "brt";
}

export function TransportModeIcon({
  kind,
  className = "h-11 w-11 text-charcoal",
}: {
  kind: TransportIconKind;
  className?: string;
}) {
  switch (kind) {
    case "rail":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <rect className="fill-gold/12 stroke-gold/50" x="10" y="14" width="28" height="22" rx="4" strokeWidth="1.2" />
          <path className={stroke} d="M14 20h20M14 26h20" strokeWidth="1.2" />
          <circle className="fill-charcoal/80" cx="17" cy="36" r="2.5" />
          <circle className="fill-charcoal/80" cx="31" cy="36" r="2.5" />
          <path className="stroke-gold" strokeWidth="1.4" d="M24 8v6" />
        </svg>
      );
    case "commuter":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <path className={stroke} d="M8 32h32M12 32V18c0-4 3-7 12-7s12 3 12 7v14" strokeWidth="1.2" />
          <path className="stroke-gold" strokeWidth="1.2" d="M20 11l4-4 4 4" />
          <rect className="fill-gold/15 stroke-gold/40" x="16" y="20" width="16" height="8" rx="1" strokeWidth="1" />
          <circle className="fill-charcoal/75" cx="16" cy="36" r="2.5" />
          <circle className="fill-charcoal/75" cx="32" cy="36" r="2.5" />
        </svg>
      );
    case "brt":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <rect className="fill-gold/10 stroke-gold/45" x="8" y="12" width="32" height="20" rx="3" strokeWidth="1.2" />
          <path className={stroke} d="M14 18h20v8H14z" strokeWidth="1.1" />
          <path className={stroke} d="M8 36h32" strokeWidth="1.2" />
          <circle className="fill-charcoal/70" cx="16" cy="36" r="2.5" />
          <circle className="fill-charcoal/70" cx="32" cy="36" r="2.5" />
        </svg>
      );
    case "app":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <rect className="fill-gold/12 stroke-gold/50" x="14" y="6" width="20" height="36" rx="4" strokeWidth="1.2" />
          <circle className="fill-gold/35 stroke-gold" cx="24" cy="38" r="2" strokeWidth="1" />
          <rect className="fill-charcoal/15" x="18" y="12" width="12" height="16" rx="2" />
          <path className="stroke-gold" strokeWidth="1.2" d="M20 16h8M20 20h5" />
        </svg>
      );
    case "taxi":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden>
          <path
            className={stroke}
            d="M10 28h28l-4-12H14l-4 12zM10 28v6h6v-6M32 28v6h6v-6"
            strokeWidth="1.2"
          />
          <rect className="fill-gold/25 stroke-gold" x="20" y="10" width="8" height="6" rx="1" strokeWidth="1" />
          <circle className="fill-charcoal/75" cx="16" cy="36" r="2.5" />
          <circle className="fill-charcoal/75" cx="32" cy="36" r="2.5" />
        </svg>
      );
  }
}