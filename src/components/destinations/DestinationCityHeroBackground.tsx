"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type Props = {
  image: string;
  poster: string;
  videoUrl?: string;
};

async function tryPlay(el: HTMLVideoElement): Promise<void> {
  try {
    await el.play();
  } catch {
    /* autoplay blocked — poster / image still visible */
  }
}

export function DestinationCityHeroBackground({ image, poster, videoUrl }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const useVideo = Boolean(videoUrl?.trim() && videoUrl.toLowerCase() !== "none");

  useEffect(() => {
    const el = ref.current;
    if (!useVideo || !el) {
      setVideoReady(false);
      return;
    }
    setVideoReady(false);
    el.load();
    const onReady = () => {
      setVideoReady(true);
      void tryPlay(el);
    };
    el.addEventListener("loadeddata", onReady);
    if (el.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) onReady();
    return () => el.removeEventListener("loadeddata", onReady);
  }, [useVideo, videoUrl]);

  return (
    <>
      <Image
        src={image}
        alt=""
        fill
        className={`object-cover transition-opacity duration-700 ${useVideo && videoReady ? "opacity-0" : "opacity-55"}`}
        priority
        sizes="100vw"
      />
      {useVideo ? (
        <video
          ref={ref}
          className={`laora-hero-video pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            videoReady ? "opacity-70" : "opacity-0"
          }`}
          src={videoUrl}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-b from-charcoal/40 via-charcoal/25 to-charcoal/75" aria-hidden />
      <div
        className="absolute inset-0 bg-gradient-to-r from-charcoal/95 via-charcoal/72 to-charcoal/35"
        aria-hidden
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,transparent_0%,rgb(28_25_23_/0.55)_55%,rgb(28_25_23_/0.92)_100%)]"
        aria-hidden
      />
    </>
  );
}