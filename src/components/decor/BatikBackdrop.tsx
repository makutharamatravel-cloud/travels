type Props = {
  className?: string;
};

/** Subtle parang-inspired linework for backgrounds (abstract, low opacity). */
export function BatikBackdrop({ className = "" }: Props) {
  return (
    <svg
      className={`pointer-events-none ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      width="100%"
      height="100%"
      aria-hidden
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          id="laora-batik"
          width="48"
          height="48"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(12)"
        >
          <path
            d="M0 24 Q12 8 24 24 T48 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
            opacity="0.35"
          />
          <path
            d="M0 36 Q12 20 24 36 T48 36"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
            opacity="0.25"
          />
        </pattern>
        <linearGradient id="laora-hero-fade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--parchment)" stopOpacity="0.92" />
          <stop offset="55%" stopColor="var(--parchment)" stopOpacity="0.65" />
          <stop offset="100%" stopColor="var(--parchment)" stopOpacity="0.98" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#laora-batik)" className="text-gold" />
      <rect width="100%" height="100%" fill="url(#laora-hero-fade)" />
    </svg>
  );
}