"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type HeroVideoClip, defaultHeroVideoPlaylist } from "@/lib/hero-media";

type Props = {
  playlist: readonly HeroVideoClip[];
};

function nextIndex(i: number, len: number): number {
  return len === 0 ? 0 : (i + 1) % len;
}

function clipAt(list: readonly HeroVideoClip[], i: number) {
  return list[i] ?? list[0];
}

async function startWhenReady(el: HTMLVideoElement): Promise<void> {
  const tryPlay = async () => {
    try {
      await el.play();
      return true;
    } catch {
      return false;
    }
  };

  if (el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
    await tryPlay();
    return;
  }

  await new Promise<void>((resolve) => {
    const done = () => {
      el.removeEventListener("canplay", onCanPlay);
      el.removeEventListener("loadeddata", onCanPlay);
      resolve();
    };
    const onCanPlay = () => done();
    el.addEventListener("canplay", onCanPlay);
    el.addEventListener("loadeddata", onCanPlay);
    window.setTimeout(done, 4_000);
  });

  await tryPlay();
}

/** Dua layer video: yang berikutnya di-preload supaya tidak “diam” setelah transisi. */
export function HeroCinemaBackground({
  playlist: playlistProp,
}: Props) {
  const playlist =
    playlistProp.length > 0 ? playlistProp : defaultHeroVideoPlaylist;

  const [playVideo, setPlayVideo] = useState(false);
  const [index, setIndex] = useState(0);
  /** Layer yang tampil (0 | 1) */
  const [visibleLayer, setVisibleLayer] = useState(0);

  const refA = useRef<HTMLVideoElement>(null);
  const refB = useRef<HTMLVideoElement>(null);

  const preloadHidden = useCallback((current: number, layerVisible: 0 | 1) => {
    const hidden = layerVisible === 0 ? refB.current : refA.current;
    if (!hidden) return;

    const upcoming = clipAt(playlist, nextIndex(current, playlist.length));
    if (hidden.getAttribute("data-clip-id") === upcoming.id) return;

    hidden.setAttribute("data-clip-id", upcoming.id);
    hidden.poster = upcoming.poster;
    hidden.src = upcoming.mp4;
    hidden.preload = "auto";
    hidden.load();
    hidden.pause();
    hidden.currentTime = 0;
  }, [playlist]);

  const advance = useCallback(async () => {
    const upcomingIndex = nextIndex(index, playlist.length);
    const nextLayer = (visibleLayer === 0 ? 1 : 0) as 0 | 1;
    const nextEl = nextLayer === 0 ? refA.current : refB.current;
    if (!nextEl) return;

    await startWhenReady(nextEl);

    const prevEl = visibleLayer === 0 ? refA.current : refB.current;
    prevEl?.pause();

    setVisibleLayer(nextLayer);
    setIndex(upcomingIndex);
    preloadHidden(upcomingIndex, nextLayer);
  }, [index, visibleLayer, preloadHidden, playlist.length]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection?.saveData;
    setPlayVideo(!reduced && !saveData);
  }, []);

  useEffect(() => {
    if (!playVideo) return;

    const a = refA.current;
    const b = refB.current;
    if (!a || !b) return;

    const first = clipAt(playlist, 0);
    const second = clipAt(playlist, playlist.length > 1 ? 1 : 0);

    a.setAttribute("data-clip-id", first.id);
    a.poster = first.poster;
    a.src = first.mp4;
    a.preload = "auto";

    b.setAttribute("data-clip-id", second.id);
    b.poster = second.poster;
    b.src = second.mp4;
    b.preload = "auto";
    b.load();

    void startWhenReady(a);
  }, [playVideo, playlist]);

  const poster = clipAt(playlist, index).poster;

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
      {playVideo ? (
        <>
          <video
            ref={refA}
            className={`laora-hero-video absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              visibleLayer === 0 ? "opacity-100" : "opacity-0"
            }`}
            muted
            playsInline
            preload="auto"
            poster={poster}
            onEnded={visibleLayer === 0 ? () => void advance() : undefined}
            onError={visibleLayer === 0 ? () => void advance() : undefined}
          />
          <video
            ref={refB}
            className={`laora-hero-video absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              visibleLayer === 1 ? "opacity-100" : "opacity-0"
            }`}
            muted
            playsInline
            preload="auto"
            poster={poster}
            onEnded={visibleLayer === 1 ? () => void advance() : undefined}
            onError={visibleLayer === 1 ? () => void advance() : undefined}
          />
        </>
      ) : (
        <div
          className="laora-hero-video h-full w-full bg-cover bg-center"
          style={{ backgroundImage: `url(${poster})` }}
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-r from-charcoal/92 via-charcoal/62 via-40% to-charcoal/18" />
      <div className="absolute inset-0 bg-gradient-to-t from-charcoal/50 via-transparent to-charcoal/20" />

      {playVideo ? (
        <div className="absolute bottom-4 left-6 flex gap-1.5 lg:left-10">
          {playlist.map((item, i) => (
            <span
              key={item.id}
              className={`h-1 rounded-full transition-[width] duration-300 ${
                i === index ? "w-5 bg-gold" : "w-1 bg-parchment/45"
              }`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}