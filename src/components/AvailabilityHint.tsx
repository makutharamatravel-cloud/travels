"use client";

import { useEffect, useState } from "react";

type AvailabilityLabels = {
  statusOpen: string;
  statusBooked: string;
  statusClosed: string;
};

export function AvailabilityHint({
  date,
  packageSlug,
  transport,
  qty: _qty,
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
  const [open, setOpen] = useState(true);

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
      const row = data.availability as { configured?: boolean; capacity: number; used: number };
      const opened = row.configured ?? row.capacity > 0;
      if (!opened) {
        setOpen(false);
        setText(labels.statusClosed);
        onStatus?.(false);
        return;
      }
      setOpen(true);
      setText(row.used > 0 ? labels.statusBooked : labels.statusOpen);
      onStatus?.(true);
    })().catch(() => {
      setText(null);
      onStatus?.(false);
    });
    return () => controller.abort();
  }, [date, packageSlug, transport, labels, onStatus]);

  if (!text) return null;
  const className = open
    ? "mt-2 font-sans text-xs text-charcoal/70"
    : "mt-2 font-sans text-xs font-medium text-charcoal/55";

  return (
    <p className={className} role="status">
      {text}
    </p>
  );
}