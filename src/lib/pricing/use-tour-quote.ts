"use client";

import { useEffect, useState } from "react";

export type TourQuoteClient = {
  currency: string;
  usesTiers: boolean;
  adultTier: string | null;
  tierLabel: string | null;
  savingsPercent: number;
  adultUnit: number;
  childUnit: number;
  guestTotal: number;
  soloAdultUnit: number | null;
  adultUnitLabel: string | null;
  childUnitLabel: string | null;
  guestTotalLabel: string | null;
  soloAdultUnitLabel: string | null;
};

export function useTourQuote(packageSlug: string, adults: number, children: number) {
  const [quote, setQuote] = useState<TourQuoteClient | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!packageSlug || adults < 1) {
      setQuote(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        packageSlug,
        adults: String(adults),
        children: String(children),
      });
      fetch(`/api/pricing/quote?${params}`, { signal: controller.signal })
        .then(async (res) => {
          const data = (await res.json()) as TourQuoteClient & { ok?: boolean; error?: string };
          if (!res.ok || data.ok === false) {
            throw new Error(data.error ?? "Quote failed");
          }
          const { ok: _ok, error: _err, ...rest } = data;
          setQuote(rest as TourQuoteClient);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          setError(err instanceof Error ? err.message : "Quote failed");
          setQuote(null);
        })
        .finally(() => setLoading(false));
    }, 200);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [packageSlug, adults, children]);

  return { quote, loading, error };
}