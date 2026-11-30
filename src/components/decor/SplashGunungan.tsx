type Props = {
  className?: string;
};

/** Rich gunungan for splash — draws stroke-by-stroke */
export function SplashGunungan({ className = "" }: Props) {
  return (
    <svg
      viewBox="0 0 200 240"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        className="laora-stroke-draw-splash"
        d="M100 16 L178 208 H22 Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.08"
      />
      <path
        className="laora-stroke-draw-splash laora-splash-delay-2"
        d="M52 208 Q100 168 148 208"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        className="laora-stroke-draw-splash laora-splash-delay-3"
        d="M70 120 Q100 78 130 120"
        stroke="currentColor"
        strokeWidth="1.3"
        opacity="0.7"
      />
      <path
        className="laora-stroke-draw-splash laora-splash-delay-4"
        d="M100 52 C88 72 88 96 100 112 C112 96 112 72 100 52 Z"
        stroke="currentColor"
        strokeWidth="1.2"
        fill="currentColor"
        fillOpacity="0.12"
      />
      <path
        className="laora-stroke-draw-splash laora-splash-delay-5"
        d="M40 208 H160"
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.5"
      />
    </svg>
  );
}