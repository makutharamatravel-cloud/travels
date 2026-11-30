"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";

const STORAGE_KEY = "makutharama_splash_v1";
const DISMISS_MS = 2800;

export function SplashScreen() {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const [phase, setPhase] = useState<"idle" | "show" | "exit" | "hidden">("idle");

  const finish = useCallback(() => {
    setPhase("exit");
    window.setTimeout(() => setPhase("hidden"), 650);
  }, []);

  useEffect(() => {
    if (isAdmin) {
      setPhase("hidden");
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = sessionStorage.getItem(STORAGE_KEY) === "1";

    if (seen || reduced) {
      setPhase("hidden");
      return;
    }

    sessionStorage.setItem(STORAGE_KEY, "1");
    setPhase("show");
    document.body.classList.add("laora-splash-active");

    const t = window.setTimeout(() => {
      finish();
    }, DISMISS_MS);

    return () => {
      window.clearTimeout(t);
      document.body.classList.remove("laora-splash-active");
    };
  }, [isAdmin, finish]);

  useEffect(() => {
    if (phase === "exit" || phase === "hidden") {
      document.body.classList.remove("laora-splash-active");
    }
  }, [phase]);

  if (phase === "idle" || phase === "hidden") return null;

  return (
    <div
      className={`laora-splash-root fixed inset-0 z-[100] flex flex-col items-center justify-center bg-parchment px-6 ${
        phase === "exit" ? "laora-splash-exit" : ""
      }`}
      aria-hidden={phase === "exit"}
    >
      <BrandLogo variant="mark" priority className="h-36 w-auto sm:h-44" />
      <BrandLogo
        variant="full"
        priority
        className="mt-6 h-20 w-auto max-w-[min(85vw,14rem)] sm:mt-8 sm:h-24 sm:max-w-[16rem]"
      />

      <div className="laora-shimmer-line mt-10 h-px w-40 opacity-70" />
      <p className="mt-4 font-sans text-[10px] tracking-[0.35em] text-charcoal/45 uppercase">
        The Grand Voyage
      </p>
    </div>
  );
}