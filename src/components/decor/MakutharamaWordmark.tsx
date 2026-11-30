type Props = {
  className?: string;
  animate?: boolean;
  variant?: "full" | "compact";
};

/** Studio wordmark — swap paths in /public/brand/makutharama-wordmark.svg when the official logo is ready. */
export function MakutharamaWordmark({
  className = "",
  animate = true,
  variant = "full",
}: Props) {
  const stroke = animate ? "laora-stroke-draw" : undefined;

  if (variant === "compact") {
    return (
      <svg
        viewBox="0 0 220 48"
        className={`text-charcoal ${className}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <path
          className={stroke}
          d="M8 40 L18 10 L28 40 Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="currentColor"
          fillOpacity="0.08"
        />
        <path
          className={animate ? `${stroke} laora-stroke-delay-2` : undefined}
          d="M38 34 C50 14 86 12 102 26 C118 40 108 38 92 38"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          className={animate ? `${stroke} laora-stroke-delay-3` : undefined}
          d="M110 18 L110 38 M124 18 C142 14 164 24 160 34"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          className={animate ? `${stroke} laora-stroke-delay-4` : undefined}
          d="M172 18 L172 38 C188 14 212 22 208 34"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 520 120"
      className={`w-full max-w-md text-charcoal ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Makutharama Puppet Studio"
    >
      <path
        className={stroke}
        d="M36 104 L56 24 L76 104 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="currentColor"
        fillOpacity="0.1"
      />
      <path
        className={animate ? `${stroke} laora-stroke-delay-1` : undefined}
        d="M56 34 Q56 50 48 58 Q56 50 64 58 Q56 50 56 34"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        className={animate ? `${stroke} laora-stroke-delay-2` : undefined}
        d="M98 78 C108 42 148 38 168 58 C188 78 178 96 154 96 C136 96 124 86 120 70"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        className={animate ? `${stroke} laora-stroke-delay-2` : undefined}
        d="M188 46 C210 40 248 46 242 72 C236 98 198 100 186 78"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        className={animate ? `${stroke} laora-stroke-delay-3` : undefined}
        d="M258 78 L258 44 M258 62 C268 44 296 44 302 62 C308 80 280 92 258 78"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        className={animate ? `${stroke} laora-stroke-delay-3` : undefined}
        d="M318 44 L318 96 M318 44 C338 40 362 48 358 70 C354 92 330 98 318 96"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        className={animate ? `${stroke} laora-stroke-delay-4` : undefined}
        d="M96 96 C180 108 340 108 424 88"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
}