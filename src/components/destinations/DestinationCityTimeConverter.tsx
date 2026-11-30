"use client";

import { useEffect, useMemo, useState } from "react";
import { GlobeTimeGlyph } from "@/components/destinations/DestinationGlyphs";
import type { Dictionary } from "@/i18n/messages/en";

type Ui = Dictionary["destinationCityUi"];

const PRESETS: { tz: string; label: string; keywords: string }[] = [
  { tz: "Asia/Jakarta", label: "Jakarta", keywords: "jakarta wib indonesia" },
  { tz: "Asia/Singapore", label: "Singapore", keywords: "singapore sgt" },
  { tz: "Asia/Tokyo", label: "Tokyo", keywords: "tokyo japan jst" },
  { tz: "Asia/Bangkok", label: "Bangkok", keywords: "thailand" },
  { tz: "Asia/Seoul", label: "Seoul", keywords: "korea kst" },
  { tz: "Asia/Dubai", label: "Dubai", keywords: "uae gst" },
  { tz: "Europe/London", label: "London", keywords: "uk gmt bst" },
  { tz: "Europe/Paris", label: "Paris", keywords: "france cet" },
  { tz: "America/New_York", label: "New York", keywords: "nyc est usa" },
  { tz: "America/Los_Angeles", label: "Los Angeles", keywords: "la pst california" },
  { tz: "Australia/Sydney", label: "Sydney", keywords: "australia aest" },
  { tz: "Pacific/Auckland", label: "Auckland", keywords: "new zealand" },
];

const CLOCK_PLACEHOLDER = "—:—:—";

function formatClock(timeZone: string, locale: string, date: Date): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

function formatDateShort(timeZone: string, locale: string, date: Date): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(date);
}

function offsetMs(timeZone: string, date = new Date()): number {
  const utc = new Date(date.toLocaleString("en-US", { timeZone: "UTC" }));
  const zoned = new Date(date.toLocaleString("en-US", { timeZone }));
  return zoned.getTime() - utc.getTime();
}

function formatOffsetLabel(ui: Ui, homeCity: string, homeTz: string, targetTz: string): string {
  const diffH = (offsetMs(targetTz) - offsetMs(homeTz)) / 3_600_000;
  const abs = Math.abs(diffH);
  const rounded =
    Math.abs(abs - Math.round(abs)) < 0.05 ? String(Math.round(abs)) : abs.toFixed(1).replace(/\.0$/, "");
  if (Math.abs(diffH) < 0.05) return ui.timeOffsetSame.replace("{city}", homeCity);
  if (diffH > 0) return ui.timeOffsetAhead.replace("{hours}", rounded).replace("{city}", homeCity);
  return ui.timeOffsetBehind.replace("{hours}", rounded).replace("{city}", homeCity);
}

export function DestinationCityTimeConverter({
  homeTimeZone,
  homeCity,
  ui,
  locale,
  className = "",
}: {
  homeTimeZone: string;
  homeCity: string;
  ui: Ui;
  locale: string;
  className?: string;
}) {
  const [now, setNow] = useState<Date | null>(null);
  const [query, setQuery] = useState("");
  const [targetTz, setTargetTz] = useState(PRESETS.find((p) => p.tz !== homeTimeZone)?.tz ?? "Asia/Tokyo");

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRESETS.filter((p) => p.tz !== homeTimeZone);
    return PRESETS.filter(
      (p) =>
        p.tz !== homeTimeZone &&
        (p.label.toLowerCase().includes(q) || p.keywords.includes(q) || p.tz.toLowerCase().includes(q)),
    );
  }, [query, homeTimeZone]);

  const homeTime = now ? formatClock(homeTimeZone, locale, now) : CLOCK_PLACEHOLDER;
  const targetTime = now ? formatClock(targetTz, locale, now) : CLOCK_PLACEHOLDER;
  const targetLabel = PRESETS.find((p) => p.tz === targetTz)?.label ?? targetTz.split("/").pop() ?? targetTz;
  const offsetHint = formatOffsetLabel(ui, homeCity, homeTimeZone, targetTz);

  return (
    <div
      className={`flex h-full flex-col rounded-2xl border border-stone-200/90 bg-white p-6 shadow-[0_10px_36px_-20px_rgb(44_40_36/0.18)] ${className}`}
    >
      <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
        <GlobeTimeGlyph />
        <h3 className="laora-dest-card-title !text-[1.375rem]">{ui.timeConverterTitle}</h3>
      </div>

      <div className="mt-5 grid gap-4">
        <ClockBlock
          label={ui.timeHomeLabel.replace("{city}", homeCity)}
          time={homeTime}
          date={now ? formatDateShort(homeTimeZone, locale, now) : "…"}
          emphasis
          live={Boolean(now)}
        />
        <ClockBlock
          label={targetLabel}
          time={targetTime}
          date={now ? formatDateShort(targetTz, locale, now) : "…"}
          hint={offsetHint}
          live={Boolean(now)}
        />
      </div>

      <label className="mt-5 block">
        <span className="laora-dest-kicker">{ui.timeCompareLabel}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={ui.timeSearchPlaceholder}
          className="input-admin mt-2 w-full text-sm"
        />
      </label>

      <div className="mt-3 flex flex-wrap gap-2">
        {filtered.map((p) => (
          <button
            key={p.tz}
            type="button"
            onClick={() => {
              setTargetTz(p.tz);
              setQuery("");
            }}
            className={`rounded-lg border px-3 py-2 font-sans text-sm font-medium transition ${
              targetTz === p.tz
                ? "border-charcoal bg-charcoal text-parchment"
                : "border-stone-200 bg-parchment text-charcoal hover:border-gold/50"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ClockBlock({
  label,
  time,
  date,
  hint,
  emphasis,
  live = false,
}: {
  label: string;
  time: string;
  date: string;
  hint?: string;
  emphasis?: boolean;
  live?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border px-4 py-4 ${emphasis ? "border-gold/40 bg-gradient-to-br from-gold/12 to-parchment" : "border-stone-200 bg-stone-50/50"}`}
    >
      <p className="laora-dest-kicker !text-charcoal/50">{label}</p>
      <p
        className={`laora-dest-stat mt-2 text-3xl sm:text-4xl ${live ? "" : "!text-charcoal/30"}`}
        aria-live={live ? "polite" : "off"}
      >
        {time}
      </p>
      <p className="mt-1 font-sans text-sm text-charcoal/60">{date}</p>
      {hint ? <p className="mt-2 font-sans text-sm font-medium text-gold">{hint}</p> : null}
    </div>
  );
}