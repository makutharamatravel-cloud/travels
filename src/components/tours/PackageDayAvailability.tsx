"use client";

import { useEffect, useState } from "react";

type Labels = {
  fullyBooked: string;
  existingBooking: string;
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
  const [tone, setTone] = useState<"ok" | "booked" | "closed">("ok");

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
      .then((data: { ok: boolean; slots?: { available: boolean; booked?: boolean }[] }) => {
        if (!data.ok || !data.slots) {
          setLine(null);
          return;
        }
        if (data.slots.length === 0) {
          setTone("closed");
          setLine(labels.fullyBooked);
          return;
        }
        const open = data.slots.filter((slot) => !slot.booked).length;
        if (open === 0) {
          setTone("booked");
          setLine(labels.existingBooking);
          return;
        }
        setTone("ok");
        setLine(fill(labels.timesOpen, { n: open }));
      })
      .catch(() => setLine(null));
    return () => controller.abort();
  }, [date, packageSlug, transport, guests, labels]);

  if (!line) return null;

  const className =
    tone === "closed"
      ? "border-stone-200/90 bg-stone-50/90 text-charcoal/70"
      : tone === "booked"
        ? "border-gold/40 bg-gold/10 text-charcoal"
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