"use client";

import { useEffect } from "react";

/** DNS + connection warm-up for Google Translate (script still loaded on demand). */
export function GoogleTranslatePrefetch({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled || typeof document === "undefined") return;

    const origins = ["https://translate.google.com", "https://translate.googleapis.com"];
    for (const href of origins) {
      if (!document.querySelector(`link[rel="dns-prefetch"][href="${href}"]`)) {
        const dns = document.createElement("link");
        dns.rel = "dns-prefetch";
        dns.href = href;
        document.head.appendChild(dns);
      }
      if (!document.querySelector(`link[rel="preconnect"][href="${href}"]`)) {
        const pc = document.createElement("link");
        pc.rel = "preconnect";
        pc.href = href;
        pc.crossOrigin = "anonymous";
        document.head.appendChild(pc);
      }
    }
  }, [enabled]);

  return null;
}