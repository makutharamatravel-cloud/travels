import { BrandLogo } from "@/components/brand/BrandLogo";

type Props = {
  className?: string;
};

/** Decorative flourish with studio logo */
export function CalligraphyAccent({ className = "" }: Props) {
  return (
    <figure className={`relative flex flex-col items-start gap-3 ${className}`} aria-hidden>
      <svg
        viewBox="0 0 280 56"
        className="w-full max-w-[260px] text-gold"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className="laora-stroke-draw"
          d="M4 38 C48 8 104 6 152 28 S236 52 276 24"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          className="laora-stroke-draw laora-stroke-delay-2"
          d="M20 44 C68 36 120 48 172 34"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeLinecap="round"
          opacity="0.55"
        />
      </svg>

      <BrandLogo
        variant="full"
        className="h-12 w-auto max-w-[13rem] laora-fade-up laora-delay-2"
      />
    </figure>
  );
}