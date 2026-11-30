import Image from "next/image";
import { brandAssets } from "@/lib/brand";

export function HeroTrustBadges({ className = "" }: { className?: string }) {
  const { tripadvisor, travelers10k } = brandAssets;

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-4 rounded-xl bg-charcoal/50 px-3 py-2 backdrop-blur-sm sm:gap-5 sm:px-4 sm:py-2.5 ${className}`}
    >
      <Image
        src={tripadvisor.src}
        alt={tripadvisor.alt}
        width={tripadvisor.width}
        height={tripadvisor.height}
        className="h-12 w-auto max-w-[8.5rem] sm:h-14 sm:max-w-[9.5rem]"
      />
      <span className="hidden h-8 w-px bg-parchment/20 sm:block" aria-hidden />
      <Image
        src={travelers10k.src}
        alt={travelers10k.alt}
        width={travelers10k.width}
        height={travelers10k.height}
        className="h-10 w-auto max-w-[7rem] sm:h-12 sm:max-w-[8rem]"
      />
    </div>
  );
}