"use client";

import { useEffect, useMemo, useState } from "react";
import { clearCalendarMonthCache, fetchCalendarMonth } from "@/lib/booking/calendar-month-client";
import { earliestBookableIso } from "@/lib/booking/lead-time";

export type TourCalendarLabels = {
  date: string;
  prevMonth: string;
  nextMonth: string;
  legendAvailable: string;
  legendLimited: string;
  legendFull: string;
  legendClosed: string;
  noneOpen: string;
  spotsLeft: string;
  usage: string;
  legendBooked: string;
  slotsPerTimeLegend: string;
  pickDateForSlots: string;
  loading: string;
  error: string;
  retry: string;
};

type CalendarDeparture = { time: string; remaining: number };

type DayOcc = {
  date: string;
  configured?: boolean;
  capacity: number;
  used: number;
  remaining: number;
  departures?: CalendarDeparture[];
};

type DayTone = "past" | "closed" | "full" | "limited" | "available" | "unknown";

function fill(template: string, vars: Record<string, string | number>) {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    template,
  );
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function toneForDay(
  iso: string,
  occ: DayOcc | undefined,
  todayIso: string,
  guestNeed: number,
  loadError: boolean,
): DayTone {
  if (iso < todayIso) return "past";
  if (loadError) return "unknown";
  const open = occ ? (occ.configured ?? occ.capacity > 0) : false;
  if (!occ || !open) return "closed";
  if (occ.remaining <= 0) return "full";
  if (occ.remaining < guestNeed) return "full";
  if (occ.remaining <= 2 || occ.remaining / Math.max(1, occ.capacity) <= 0.25) return "limited";
  return "available";
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

function departureAria(departures: CalendarDeparture[]): string {
  return departures.map((d) => `${d.time} ${d.remaining}`).join(", ");
}

function toneDotClass(tone: DayTone): string {
  if (tone === "full") return "bg-red-300 ring-red-400/70";
  if (tone === "limited") return "bg-amber-300 ring-amber-400/60";
  if (tone === "available") return "bg-emerald-500 ring-emerald-700/40";
  if (tone === "closed") return "bg-stone-300 ring-stone-400/70";
  if (tone === "unknown") return "bg-stone-200 ring-stone-300";
  return "bg-transparent ring-transparent";
}

function SelectedDaySlots({
  departures,
  guestNeed,
  legendFull,
  spotsLeft,
}: {
  departures: CalendarDeparture[];
  guestNeed: number;
  legendFull: string;
  spotsLeft: string;
}) {
  return (
    <div className="mt-3 rounded-xl border border-stone-200/90 bg-white/80 px-3 py-2.5">
      <ul className="flex flex-wrap gap-2">
        {departures.map((dep) => {
          const tight = dep.remaining <= 0 || dep.remaining < guestNeed;
          const warn =
            !tight && dep.remaining > 0 && (dep.remaining <= 2 || dep.remaining / Math.max(1, guestNeed) <= 2);
          const chipClass = tight
            ? "border-red-200/90 bg-red-50/90 text-red-900/80"
            : warn
              ? "border-amber-300/80 bg-amber-50/90 text-charcoal"
              : "border-stone-200 bg-parchment/50 text-charcoal";
          return (
            <li
              key={dep.time}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-sans text-xs tabular-nums ${chipClass}`}
            >
              <span className="font-semibold">{dep.time}</span>
              <span className="text-charcoal/45" aria-hidden>
                ·
              </span>
              <span className="font-medium">
                {dep.remaining <= 0 ? legendFull : fill(spotsLeft, { n: dep.remaining })}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export type TourBookingCalendarPanel = {
  daysByDate: Record<string, DayOcc>;
  loading: boolean;
  error: boolean;
  onMonthChange: (month: string) => void;
  onRetry: () => void;
};

export function TourBookingCalendar({
  packageSlug,
  transport,
  guestNeed,
  value,
  onChange,
  labels,
  minDate,
  className,
  panel,
}: {
  packageSlug: string;
  transport: "shared" | "vip";
  guestNeed: number;
  value: string;
  onChange: (iso: string) => void;
  labels: TourCalendarLabels;
  minDate: string;
  className?: string;
  /** Parent loads month + slots via `/api/booking/visitor-panel` (one Sheets round-trip). */
  panel?: TourBookingCalendarPanel;
}) {
  const todayIso = useMemo(() => {
    const earliest = earliestBookableIso();
    return minDate > earliest ? minDate : earliest;
  }, [minDate]);
  const [viewMonth, setViewMonth] = useState(() => {
    const base = value && value >= todayIso ? new Date(`${value}T12:00:00`) : new Date(`${todayIso}T12:00:00`);
    return monthKey(base);
  });
  const [byDateLocal, setByDateLocal] = useState<Record<string, DayOcc>>({});
  const [loadingLocal, setLoadingLocal] = useState(false);
  const [loadErrorLocal, setLoadErrorLocal] = useState(false);

  const byDate = panel?.daysByDate ?? byDateLocal;
  const loading = panel?.loading ?? loadingLocal;
  const loadError = panel?.error ?? loadErrorLocal;

  const notifyMonthChange = panel?.onMonthChange;
  useEffect(() => {
    notifyMonthChange?.(viewMonth);
  }, [viewMonth, notifyMonthChange]);

  useEffect(() => {
    if (panel) return;
    let alive = true;
    setLoadingLocal(true);
    setLoadErrorLocal(false);
    void fetchCalendarMonth(packageSlug, transport, viewMonth)
      .then((days) => {
        if (!alive) return;
        const map: Record<string, DayOcc> = {};
        for (const d of days) map[d.date] = d;
        setByDateLocal(map);
        setLoadErrorLocal(false);
      })
      .catch(() => {
        if (!alive) return;
        setByDateLocal({});
        setLoadErrorLocal(true);
      })
      .finally(() => {
        if (alive) setLoadingLocal(false);
      });
    return () => {
      alive = false;
    };
  }, [viewMonth, packageSlug, transport, panel]);

  function retryMonth() {
    if (panel) {
      panel.onRetry();
      return;
    }
    clearCalendarMonthCache(packageSlug, transport, viewMonth);
    setLoadingLocal(true);
    setLoadErrorLocal(false);
    void fetchCalendarMonth(packageSlug, transport, viewMonth)
      .then((days) => {
        const map: Record<string, DayOcc> = {};
        for (const d of days) map[d.date] = d;
        setByDateLocal(map);
        setLoadErrorLocal(false);
      })
      .catch(() => {
        setByDateLocal({});
        setLoadErrorLocal(true);
      })
      .finally(() => setLoadingLocal(false));
  }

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
    const next = monthKey(d);
    setViewMonth(next);
    if (panel) panel.onMonthChange(next);
  }

  const need = transport === "vip" ? 1 : guestNeed;
  const selectedOcc = value && value >= todayIso ? byDate[value] : undefined;
  const openThisMonth = cells.some((cell) => {
    if (!cell.iso) return false;
    const tone = toneForDay(cell.iso, byDate[cell.iso], todayIso, need, loadError);
    return tone === "available" || tone === "limited";
  });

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
            onClick={() => retryMonth()}
            className="font-sans text-xs font-semibold text-charcoal underline decoration-gold/60 underline-offset-2 hover:text-gold"
          >
            {labels.retry}
          </button>
        </div>
      ) : null}

      {!loading && !loadError && !openThisMonth ? (
        <p className="mt-3 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 font-sans text-[11px] leading-relaxed text-charcoal/65">
          {labels.noneOpen}
        </p>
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
            const tone = toneForDay(cell.iso, occ, todayIso, need, loadError);
            const selected = value === cell.iso && cell.iso >= todayIso;
            const disabled =
              tone === "past" ||
              cell.iso < todayIso ||
              tone === "unknown" ||
              tone === "closed" ||
              tone === "full";

            const toneClass =
              tone === "full"
                ? "border-red-200/80 bg-red-50/90 text-red-900/55"
                : tone === "limited"
                  ? "border-amber-300/80 bg-amber-50/90 text-charcoal"
                  : tone === "closed"
                    ? "border-stone-200/80 bg-stone-100 text-charcoal/40"
                  : tone === "unknown"
                    ? "border-stone-200/60 bg-stone-50/80 text-charcoal/40"
                    : tone === "past"
                      ? "border-transparent bg-transparent text-charcoal/25"
                      : "border-emerald-300/90 bg-emerald-50 text-charcoal hover:border-emerald-500 hover:bg-emerald-50";

            return (
              <button
                key={cell.iso}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (!cell.iso || cell.iso < todayIso) return;
                  onChange(cell.iso);
                }}
                aria-label={
                  tone !== "past" && occ?.departures?.length
                    ? `${cell.day}, ${departureAria(occ.departures)}`
                    : undefined
                }
                className={`relative flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border text-center transition ${toneClass} ${
                  selected ? "z-[1] border-charcoal bg-gold/12 shadow-sm ring-2 ring-charcoal/90 ring-offset-1 ring-offset-parchment" : ""
                } ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
              >
                <span className="font-sans text-sm font-semibold tabular-nums leading-none">{cell.day}</span>
                {tone === "available" || tone === "limited" || tone === "full" ? (
                  <span className="font-sans text-[8px] leading-none font-semibold tabular-nums text-charcoal/70">
                    {occ?.remaining ?? 0}
                  </span>
                ) : tone === "closed" ? (
                  <span
                    className={`h-1 w-1 shrink-0 rounded-full ring-1 ${toneDotClass(tone)}`}
                    aria-hidden
                  />
                ) : null}
                {tone !== "past" && occ && occ.used > 0 ? (
                  <span
                    className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-gold shadow-sm ring-1 ring-white"
                    title={`${occ.used}/${occ.capacity}`}
                    aria-hidden
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {value && selectedOcc?.departures && selectedOcc.departures.length > 0 ? (
          <div className="mt-3 border-t border-stone-200/70 pt-3">
            <p className="font-sans text-[10px] font-semibold tracking-[0.12em] text-charcoal/55 uppercase">
              {labels.slotsPerTimeLegend}
            </p>
            <SelectedDaySlots
              departures={selectedOcc.departures}
              guestNeed={need}
              legendFull={labels.legendFull}
              spotsLeft={labels.spotsLeft}
            />
          </div>
        ) : (
          <p className="mt-3 border-t border-stone-200/70 pt-3 font-sans text-[10px] leading-snug text-charcoal/50">
            {labels.pickDateForSlots}
          </p>
        )}

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-stone-200/70 pt-3 font-sans text-[9px] text-charcoal/55">
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 ring-1 ring-emerald-700/30" />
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
            <span className="h-2 w-2 rounded-full bg-stone-300 ring-1 ring-stone-400/60" />
            {labels.legendClosed}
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