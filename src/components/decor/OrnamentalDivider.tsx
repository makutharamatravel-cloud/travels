type Props = {
  className?: string;
};

export function OrnamentalDivider({ className = "" }: Props) {
  return (
    <figure className={`flex items-center justify-center gap-4 ${className}`} aria-hidden>
      <span className="h-px w-12 bg-gradient-to-r from-transparent to-gold/50 sm:w-16" />
      <svg viewBox="0 0 32 32" className="h-8 w-8 text-gold laora-float-slow" fill="none">
        <path
          className="laora-stroke-draw"
          d="M16 4 L28 26 L4 26 Z"
          stroke="currentColor"
          strokeWidth="1"
          fill="currentColor"
          fillOpacity="0.08"
        />
        <circle cx="16" cy="14" r="2.5" fill="currentColor" fillOpacity="0.35" />
      </svg>
      <span className="h-px w-12 bg-gradient-to-l from-transparent to-gold/50 sm:w-16" />
    </figure>
  );
}