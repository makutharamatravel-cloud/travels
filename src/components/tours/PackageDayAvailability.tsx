"use client";

import { useEffect, useState } from "react";

type Labels = {
  fullyBooked: string;
  loading: string;
  timesOpen: string;
};

function fill(template: string, vars: Record<string, string | number>) {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    template,
  );
}

export function PackageDayAvailability({
  packageSlug,
  date,
  guests = 2,
  transport = "shared",
  labels,
}: {
  packageSlug: string;
  date: string;
  guests?: number;
  transport?: "shared" | "vip";
  labels: Labels;
}) {
  const [line, setLine] = useState<string | null>(null);
  const [tone, setTone] = useState<"ok" | "warn" | "full">("ok");

  useEffect(() => {
    if (!date || !packageSlug) {
      setLine(null);
      return;
    }
    const controller = new AbortController();
    const q = new URLSearchParams({
      date,
      package: packageSlug,
      transport,
      guests: String(guests),
    });
    setLine(labels.loading);
    void fetch(`/api/booking/availability-times?${q}`, { signal: controller.signal, cache: "no-store" })
      .then((res) => res.json())
      .then((data: { ok: boolean; slots?: { available: boolean }[] }) => {
        if (!data.ok || !data.slots) {
          setLine(null);
          return;
        }
        const open = data.slots.filter((slot) => slot.available).length;
        if (open === 0) {
          setTone("full");
          setLine(labels.fullyBooked);
          return;
        }
        setTone(open === 1 ? "warn" : "ok");
        setLine(fill(labels.timesOpen, { n: open }));
      })
      .catch(() => setLine(null));
    return () => controller.abort();
  }, [date, packageSlug, transport, guests, labels]);

  if (!line) return null;

  const className =
    tone === "full"
      ? "border-red-200/90 bg-red-50/90 text-red-900"
      : tone === "warn"
        ? "border-amber-200/90 bg-amber-50/90 text-amber-950"
        : "border-emerald-200/90 bg-emerald-50/90 text-emerald-950";

  return (
    <p
      className={`mt-3 rounded-lg border px-3 py-2 font-sans text-[11px] font-medium leading-snug ${className}`}
      role="status"
    >
      {line}
    </p>
  );
}