"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { earliestBookableIso } from "@/lib/booking/lead-time";

export type TourCalendarLabels = {
  date: string;
  prevMonth: string;
  nextMonth: string;
  legendAvailable: string;
  legendLimited: string;
  legendFull: string;
  spotsLeft: string;
  usage: string;
  legendBooked: string;
  loading: string;
  error: string;
  retry: string;
};

type DayOcc = {
  date: string;
  capacity: number;
  used: number;
  remaining: number;
};

type DayTone = "past" | "full" | "limited" | "available";

function fill(template: string, vars: Record<string, string | number>) {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    template,
  );
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function toneForDay(iso: string, occ: DayOcc | undefined, todayIso: string, guestNeed: number): DayTone {
  if (iso < todayIso) return "past";
  if (!occ || occ.remaining <= 0) return "full";
  if (occ.remaining < guestNeed) return "full";
  if (occ.remaining <= 2 || occ.remaining / Math.max(1, occ.capacity) <= 0.25) return "limited";
  return "available";
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

export function TourBookingCalendar({
  packageSlug,
  transport,
  guestNeed,
  value,
  onChange,
  labels,
  minDate,
  className,
}: {
  packageSlug: string;
  transport: "shared" | "vip";
  guestNeed: number;
  value: string;
  onChange: (iso: string) => void;
  labels: TourCalendarLabels;
  minDate: string;
  className?: string;
}) {
  const todayIso = useMemo(() => {
    const earliest = earliestBookableIso();
    return minDate > earliest ? minDate : earliest;
  }, [minDate]);
  const [viewMonth, setViewMonth] = useState(() => {
    const base = value && value >= todayIso ? new Date(`${value}T12:00:00`) : new Date(`${todayIso}T12:00:00`);
    return monthKey(base);
  });
  const [byDate, setByDate] = useState<Record<string, DayOcc>>({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const fetchMonth = useCallback(
    async (month: string, signal?: AbortSignal) => {
      setLoading(true);
      setLoadError(false);
      try {
        const q = new URLSearchParams({ package: packageSlug, transport, month });
        const res = await fetch(`/api/booking/availability-calendar?${q}`, { signal, cache: "no-store" });
        const data = (await res.json()) as {
          ok: boolean;
          days?: DayOcc[];
        };
        if (!data.ok || !data.days) {
          setByDate({});
          setLoadError(true);
          return;
        }
        const map: Record<string, DayOcc> = {};
        for (const d of data.days) map[d.date] = d;
        setByDate(map);
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setByDate({});
          setLoadError(true);
        }
      } finally {
        setLoading(false);
      }
    },
    [packageSlug, transport],
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchMonth(viewMonth, controller.signal);
    return () => controller.abort();
  }, [viewMonth, fetchMonth]);

  useEffect(() => {
    if (value) {
      const mk = value.slice(0, 7);
      setViewMonth((prev) => (prev === mk ? prev : mk));
    }
  }, [value]);

  const { year, monthIndex, cells } = useMemo(() => {
    const parsed = /^(\d{4})-(\d{2})$/.exec(viewMonth);
    const year = parsed ? Number.parseInt(parsed[1], 10) : new Date().getFullYear();
    const monthIndex = parsed ? Number.parseInt(parsed[2], 10) - 1 : new Date().getMonth();
    const first = new Date(year, monthIndex, 1);
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    const startPad = first.getDay();
    const cells: { iso: string | null; day: number | null }[] = [];
    for (let i = 0; i < startPad; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= lastDay; d++) {
      const iso = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ iso, day: d });
    }
    return { year, monthIndex, cells };
  }, [viewMonth]);

  const monthLabel = useMemo(() => {
    try {
      return new Date(year, monthIndex, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
    } catch {
      return viewMonth;
    }
  }, [year, monthIndex, viewMonth]);

  function shiftMonth(delta: number) {
    const d = new Date(year, monthIndex + delta, 1);
    setViewMonth(monthKey(d));
  }

  return (
    <div className={className ?? "mt-2"}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-sans text-[10px] font-semibold tracking-[0.15em] text-charcoal/55 uppercase">
          {labels.date}
        </span>
        {loading ? (
          <span className="font-sans text-[10px] text-charcoal/45">{labels.loading}</span>
        ) : null}
      </div>

      {loadError ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-red-200/80 bg-red-50/80 px-3 py-2">
          <p className="font-sans text-xs text-red-900/80">{labels.error}</p>
          <button
            type="button"
            onClick={() => void fetchMonth(viewMonth)}
            className="font-sans text-xs font-semibold text-charcoal underline decoration-gold/60 underline-offset-2 hover:text-gold"
          >
            {labels.retry}
          </button>
        </div>
      ) : null}

      <div className="laora-tour-book-total mt-1.5 overflow-hidden p-2.5 sm:p-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 bg-white text-charcoal/70 transition hover:border-gold/40 hover:text-charcoal"
            aria-label={labels.prevMonth}
          >
            ‹
          </button>
          <p className="font-display text-base text-charcoal capitalize">{monthLabel}</p>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 bg-white text-charcoal/70 transition hover:border-gold/40 hover:text-charcoal"
            aria-label={labels.nextMonth}
          >
            ›
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center font-sans text-[10px] font-semibold text-charcoal/45">
          {WEEKDAYS.map((w) => (
            <span key={w} className="py-1">
              {w}
            </span>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((cell, i) => {
            if (!cell.iso || cell.day == null) {
              return <div key={`pad-${i}`} className="aspect-square" aria-hidden />;
            }
            const occ = byDate[cell.iso];
            const tone = toneForDay(cell.iso, occ, todayIso, transport === "vip" ? 1 : guestNeed);
            const selected = value === cell.iso && cell.iso >= todayIso;
            const disabled = tone === "past" || cell.iso < todayIso;

            const toneClass =
              tone === "full"
                ? "border-red-200/80 bg-red-50/90 text-red-900/55"
                : tone === "limited"
                  ? "border-amber-300/80 bg-amber-50/90 text-charcoal"
                  : tone === "past"
                    ? "border-transparent bg-transparent text-charcoal/25"
                    : "border-stone-200/80 bg-white text-charcoal hover:border-gold/45 hover:bg-parchment/80";

            return (
              <button
                key={cell.iso}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (!cell.iso || cell.iso < todayIso) return;
                  onChange(cell.iso);
                }}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-lg border text-center transition ${toneClass} ${
                  selected ? "!border-charcoal !bg-charcoal !text-parchment shadow-sm" : ""
                } ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
              >
                <span className="font-sans text-xs font-semibold tabular-nums">{cell.day}</span>
                {tone !== "past" && occ ? (
                  <span
                    className={`mt-0.5 max-w-full truncate px-0.5 font-sans text-[8px] font-medium leading-none ${
                      selected ? "text-parchment/80" : tone === "full" ? "text-red-800/70" : "text-charcoal/50"
                    }`}
                  >
                    {tone === "full"
                      ? labels.legendFull
                      : occ.used > 0
                        ? fill(labels.usage, { used: occ.used, capacity: occ.capacity })
                        : fill(labels.spotsLeft, { n: occ.remaining })}
                  </span>
                ) : null}
                {tone !== "past" && occ && occ.used > 0 && !selected ? (
                  <span
                    className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-gold shadow-sm ring-1 ring-white"
                    title={`${occ.used}/${occ.capacity}`}
                    aria-hidden
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-stone-200/70 pt-3 font-sans text-[9px] text-charcoal/55">
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white ring-1 ring-stone-300" />
            {labels.legendAvailable}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-200 ring-1 ring-amber-400/60" />
            {labels.legendLimited}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-200 ring-1 ring-red-300/80" />
            {labels.legendFull}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-gold ring-1 ring-gold/50" />
            {labels.legendBooked}
          </li>
        </ul>
      </div>
    </div>
  );
}