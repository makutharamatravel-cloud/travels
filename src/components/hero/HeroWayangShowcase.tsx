import { GununganSilhouette } from "@/components/decor/GununganSilhouette";
import { WayangOutlineStage } from "@/components/decor/WayangOutlineStage";

/** Panggung kelir — wayang dibingkai (bukan kartu mengambang). */
export function HeroWayangShowcase() {
  return (
    <figure className="laora-wayang-frame relative mx-auto w-full max-w-[15rem] lg:mx-0 lg:ml-auto">
      <div className="relative flex justify-center border border-b-0 border-gold/45 bg-charcoal/45 px-3 py-2 backdrop-blur-md">
        <GununganSilhouette className="h-8 w-10 text-gold sm:h-9 sm:w-11" animate={false} />
      </div>

      <div className="relative border border-gold/40 bg-gradient-to-b from-charcoal/55 via-charcoal/35 to-charcoal/50 px-2.5 pb-3 pt-2.5 backdrop-blur-md">
        <div
          className="pointer-events-none absolute inset-y-3 left-0 w-px bg-gradient-to-b from-transparent via-gold/50 to-transparent"
          aria-hidden
        />

        <WayangOutlineStage
          className="rounded-sm shadow-none ring-1 ring-parchment/15"
          intervalMs={5500}
        />

        <div
          className="pointer-events-none absolute inset-y-3 right-0 w-px bg-gradient-to-b from-transparent via-gold/50 to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-3 bottom-4 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent"
          aria-hidden
        />
      </div>

      <figcaption className="border border-t-0 border-gold/40 bg-charcoal/65 px-3 py-2 text-center font-sans text-[8px] font-medium tracking-[0.22em] text-parchment/80 uppercase backdrop-blur-md sm:text-[9px]">
        Makutharama · Wayang kulit
      </figcaption>

      <span
        className="block h-1.5 w-full bg-gradient-to-r from-transparent via-gold/55 to-transparent opacity-80"
        aria-hidden
      />
    </figure>
  );
}