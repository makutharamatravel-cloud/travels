"use client";

import { useEffect, useState } from "react";

type AvailabilityLabels = {
  slotsLeft: string;
  fullyBooked: string;
  notEnoughSeats: string;
  unitShared: string;
  unitVip: string;
};

function fill(template: string, vars: Record<string, string | number>) {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    template,
  );
}

export function AvailabilityHint({
  date,
  packageSlug,
  transport,
  qty,
  labels,
  onStatus,
}: {
  date: string;
  packageSlug: string;
  transport: "vip" | "shared";
  qty: number;
  labels: AvailabilityLabels;
  onStatus?: (ok: boolean) => void;
}) {
  const [text, setText] = useState<string | null>(null);
  const [tone, setTone] = useState<"ok" | "warn" | "full">("ok");

  useEffect(() => {
    if (!date || !packageSlug) {
      setText(null);
      onStatus?.(true);
      return;
    }
    const controller = new AbortController();
    (async () => {
      const q = new URLSearchParams({ date, package: packageSlug, transport });
      const res = await fetch(`/api/booking/availability?${q}`, { signal: controller.signal, cache: "no-store" });
      const data = (await res.json()) as {
        ok: boolean;
        availability?: { remaining: number; capacity: number; used: number };
      };
      if (!data.ok || !data.availability) {
        setText(null);
        onStatus?.(false);
        return;
      }
      const { remaining, capacity } = data.availability;
      const unit = transport === "vip" ? labels.unitVip : labels.unitShared;
      const need = transport === "vip" ? 1 : qty;

      if (remaining === 0) {
        setTone("full");
        setText(labels.fullyBooked);
        onStatus?.(false);
      } else if (need > remaining) {
        setTone("full");
        setText(fill(labels.notEnoughSeats, { qty, remaining }));
        onStatus?.(false);
      } else {
        setTone(remaining <= 2 ? "warn" : "ok");
        setText(fill(labels.slotsLeft, { remaining, capacity, unit }));
        onStatus?.(true);
      }
    })().catch(() => {
      setText(null);
      onStatus?.(false);
    });
    return () => controller.abort();
  }, [date, packageSlug, transport, qty, labels, onStatus]);

  if (!text) return null;
  const className =
    tone === "full"
      ? "mt-2 font-sans text-xs font-medium text-red-800"
      : tone === "warn"
        ? "mt-2 font-sans text-xs text-amber-900"
        : "mt-2 font-sans text-xs text-charcoal/55";

  return (
    <p className={className} role="status">
      {text}
    </p>
  );
}