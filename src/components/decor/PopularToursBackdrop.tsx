import { GununganSilhouette } from "@/components/decor/GununganSilhouette";
import { JavaneseWatermark } from "@/components/decor/JavaneseWatermark";

/** Wayang & aksara Jawa — ringan, tidak menambah tinggi section. */
export function PopularToursBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 laora-popular-tours-bg" />

      <div className="absolute -top-10 -right-8 scale-[0.42] origin-top-right opacity-90 sm:-right-4 sm:scale-[0.48]">
        <JavaneseWatermark script="nusantara" jawi={false} />
      </div>

      <GununganSilhouette
        animate={false}
        className="absolute top-6 left-0 h-14 w-12 text-gold/[0.12] sm:h-16 sm:w-14"
      />
    </div>
  );
}