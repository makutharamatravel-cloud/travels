type Props = {
  className?: string;
  animate?: boolean;
};

/** Stylized wayang gunungan (mountain of life) — decorative, not a traced artwork. */
export function GununganSilhouette({ className = "", animate = true }: Props) {
  return (
    <svg
      viewBox="0 0 120 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <path
        className={animate ? "laora-stroke-draw" : undefined}
        d="M60 8 L108 118 L12 118 Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.06"
      />
      <path
        className={animate ? "laora-stroke-draw laora-stroke-delay-2" : undefined}
        d="M28 118 Q60 88 92 118"
        stroke="currentColor"
        strokeWidth="1"
        fill="none"
        opacity="0.55"
      />
      <path
        className={animate ? "laora-stroke-draw laora-stroke-delay-3" : undefined}
        d="M36 74 Q60 52 84 74"
        stroke="currentColor"
        strokeWidth="0.9"
        fill="none"
        opacity="0.4"
      />
      <circle cx="60" cy="42" r="4" fill="currentColor" fillOpacity="0.2" />
    </svg>
  );
}