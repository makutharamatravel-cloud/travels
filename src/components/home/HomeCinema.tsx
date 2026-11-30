import { Hero } from "@/components/Hero";
import { HeroCinemaBackground } from "@/components/hero/HeroCinemaBackground";
import { getHeroVideoPlaylist } from "@/lib/hero/hero-video-settings";

/** Hero sinematik — tinggi = sisa viewport di bawah navbar sticky. */
export async function HomeCinema() {
  const playlist = await getHeroVideoPlaylist();

  return (
    <section className="laora-home-cinema relative flex h-[calc(100dvh-var(--site-header-offset))] max-h-[calc(100dvh-var(--site-header-offset))] flex-col overflow-hidden">
      <HeroCinemaBackground playlist={playlist} />
      <div className="relative z-[1] flex min-h-0 flex-1 flex-col">
        <Hero />
      </div>
    </section>
  );
}