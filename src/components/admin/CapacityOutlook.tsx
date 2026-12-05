"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { OccupancyResult } from "@/lib/booking/occupancy";
import { parseDepartureTimesInput } from "@/lib/booking/departure-times";
import { normalizeStartTime, slotsForBucket } from "@/lib/booking/time-slots";
import type { DurationBucket } from "@/lib/sheets/packages";
import { AdminTableWrap } from "@/components/admin/admin-ui";

type PackageOption = { slug: string; name: string; durationBucket?: DurationBucket };

type OverrideRow = {
  date: string;
  packageSlug: string;
  transport: "vip" | "shared";
  capacity: number;
  departureTimes?: string;
};

type ViewMode = "table" | "calendar";

type CapacityTemplates = Record<string, { shared: number; vip: number }>;

const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function jakartaTodayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

function jakartaYearMonth(): string {
  return jakartaTodayIso().slice(0, 7);
}

function addMonths(yearMonth: string, delta: number): string {
  const parsed = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!parsed) return jakartaYearMonth();
  const year = Number.parseInt(parsed[1], 10);
  const monthIndex = Number.parseInt(parsed[2], 10) - 1 + delta;
  const d = new Date(year, monthIndex, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function addDaysToIso(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function buildMonthCells(yearMonth: string): { iso: string; inMonth: boolean }[] {
  const parsed = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!parsed) return [];
  const year = Number.parseInt(parsed[1], 10);
  const monthIndex = Number.parseInt(parsed[2], 10) - 1;
  const firstIso = `${year}-${String(monthIndex + 1).padStart(2, "0")}-01`;
  const first = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const startPad = (first.getDay() + 6) % 7;
  const cells: { iso: string; inMonth: boolean }[] = [];

  for (let i = startPad - 1; i >= 0; i--) {
    cells.push({ iso: addDaysToIso(firstIso, -(i + 1)), inMonth: false });
  }
  for (let d = 1; d <= lastDay; d++) {
    const iso = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ iso, inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1]!.iso;
    cells.push({ iso: addDaysToIso(last, 1), inMonth: false });
  }
  return cells;
}

function monthTitle(yearMonth: string): string {
  const parsed = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!parsed) return yearMonth;
  const year = Number.parseInt(parsed[1], 10);
  const monthIndex = Number.parseInt(parsed[2], 10) - 1;
  if (monthIndex < 0 || monthIndex > 11) return yearMonth;
  return `${MONTH_LABELS[monthIndex]} ${year}`;
}

function scheduleKey(date: string, packageSlug: string, transport: string): string {
  return `${date}|${packageSlug}|${transport}`;
}

function offeredTimes(pkg: PackageOption | undefined): string[] {
  return slotsForBucket(pkg?.durationBucket ?? "half").map((s) => s.time);
}

function seedMonthFromGrid(
  rows: OccupancyResult[],
  packageSlug: string,
  transport: "shared" | "vip",
  viewMonth: string,
): OccupancyResult[] {
  return rows.filter(
    (r) =>
      r.packageSlug === packageSlug &&
      r.transport === transport &&
      r.date.startsWith(`${viewMonth}-`),
  );
}

function PickupTimeChips({
  times,
  selected,
  onChange,
  disabled,
}: {
  times: string[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const [timeError, setTimeError] = useState<string | null>(null);
  const shown = useMemo(() => {
    return [...new Set([...times, ...selected])].sort();
  }, [times, selected]);

  function addDraft() {
    const time = normalizeStartTime(draft);
    if (!time) {
      setTimeError("Pakai format 07:30 atau 10:00.");
      return;
    }
    const next = new Set(selected);
    next.add(time);
    onChange(next);
    setDraft("");
    setTimeError(null);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {shown.map((time) => {
          const on = selected.has(time);
          const custom = !times.includes(time);
          return (
            <button
              key={time}
              type="button"
              disabled={disabled}
              onClick={() => {
                const next = new Set(selected);
                if (on) next.delete(time);
                else next.add(time);
                onChange(next);
              }}
              className={`rounded-full border px-3 py-1 font-mono text-xs tabular-nums transition ${
                on
                  ? "border-charcoal bg-charcoal text-parchment"
                  : "border-stone-300 bg-white text-charcoal hover:border-gold"
              } disabled:opacity-50`}
              title={custom ? "Jam yang Anda tambahkan" : undefined}
            >
              {time}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          type="time"
          step={300}
          disabled={disabled}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setTimeError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addDraft();
            }
          }}
          className="input-admin h-9 w-32 font-mono text-xs"
          aria-label="Tambah jam jemput"
        />
        <button
          type="button"
          disabled={disabled || !draft}
          onClick={addDraft}
          className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-charcoal hover:border-charcoal disabled:opacity-50"
        >
          Tambah jam
        </button>
        <span className="text-[11px] text-charcoal/45">Klik chip untuk nyalakan atau matikan.</span>
      </div>
      {timeError ? <p className="mt-1 text-xs text-red-700">{timeError}</p> : null}
    </div>
  );
}

export function CapacityOutlook({
  rows,
  packages,
  dayCount: _dayCount,
  minBookableDate,
  overrides = [],
  capacityTemplates = {},
  readOnly = false,
  heading = "Booking outlook",
  description,
  initialPackageSlug,
  initialTransport,
  initialMonthRows,
  initialViewMonth,
}: {
  rows: OccupancyResult[];
  packages: PackageOption[];
  dayCount: number;
  minBookableDate: string;
  /** @deprecated use overrides */
  overrideKeys?: readonly string[];
  overrides?: OverrideRow[];
  capacityTemplates?: CapacityTemplates;
  readOnly?: boolean;
  heading?: string;
  description?: string;
  initialPackageSlug?: string;
  initialTransport?: "shared" | "vip";
  initialMonthRows?: OccupancyResult[];
  initialViewMonth?: string;
}) {
  const defaultPackage = initialPackageSlug ?? packages[0]?.slug ?? "";
  const defaultTransport = initialTransport ?? "shared";
  const defaultMonth = initialViewMonth ?? jakartaYearMonth();

  const router = useRouter();
  const [view, setView] = useState<ViewMode>("calendar");
  const [packageSlug, setPackageSlug] = useState(defaultPackage);
  const [transport, setTransport] = useState<"shared" | "vip">(defaultTransport);
  const [viewMonth, setViewMonth] = useState(defaultMonth);
  const [monthRows, setMonthRows] = useState<OccupancyResult[]>(() => {
    if (initialMonthRows?.length) return initialMonthRows;
    return seedMonthFromGrid(rows, defaultPackage, defaultTransport, defaultMonth);
  });
  const [monthLoading, setMonthLoading] = useState(false);
  const [monthError, setMonthError] = useState<string | null>(null);
  const [picked, setPicked] = useState<OccupancyResult | null>(null);
  const [editCapacity, setEditCapacity] = useState("");
  const [editTimes, setEditTimes] = useState<Set<string>>(() => new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkStart, setBulkStart] = useState(minBookableDate);
  const [bulkEnd, setBulkEnd] = useState("");
  const [bulkCapacity, setBulkCapacity] = useState("");
  const [bulkTimes, setBulkTimes] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const overrideMap = useMemo(() => {
    const map = new Map<string, OverrideRow>();
    for (const row of overrides) {
      map.set(scheduleKey(row.date, row.packageSlug, row.transport), row);
    }
    return map;
  }, [overrides]);

  const activePackage = useMemo(
    () => packages.find((p) => p.slug === packageSlug),
    [packages, packageSlug],
  );
  const timeOptions = useMemo(() => offeredTimes(activePackage), [activePackage]);

  const templateSeats = useMemo(() => {
    const row = capacityTemplates[packageSlug];
    if (!row) return transport === "vip" ? 3 : 12;
    return transport === "vip" ? row.vip : row.shared;
  }, [capacityTemplates, packageSlug, transport]);

  useEffect(() => {
    setBulkTimes(new Set(timeOptions));
    if (!bulkCapacity) setBulkCapacity(String(templateSeats));
  }, [timeOptions, templateSeats, bulkCapacity]);

  const yearOptions = useMemo(() => {
    const y = Number.parseInt(jakartaYearMonth().slice(0, 4), 10);
    const out: number[] = [];
    for (let i = y - 1; i <= y + 2; i++) out.push(i);
    return out;
  }, []);

  const monthIndex = Number.parseInt(viewMonth.slice(5, 7), 10) - 1;

  const loadMonth = useCallback(async () => {
    if (!packageSlug || !viewMonth) return;
    setMonthLoading(true);
    setMonthError(null);
    try {
      const q = new URLSearchParams({
        month: viewMonth,
        package: packageSlug,
        transport,
      });
      const res = await fetch(`/api/admin/occupancy-month?${q}`, {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = (await res.json()) as { ok?: boolean; rows?: OccupancyResult[]; error?: string };
      if (!res.ok || !data.ok || !data.rows) {
        setMonthError(data.error ?? "Could not load month.");
        const fallback = rows.filter(
          (r) =>
            r.packageSlug === packageSlug &&
            r.transport === transport &&
            r.date.startsWith(`${viewMonth}-`),
        );
        setMonthRows(fallback.length > 0 ? fallback : []);
        return;
      }
      setMonthRows(data.rows);
    } catch {
      setMonthError("Network error.");
      setMonthRows([]);
    } finally {
      setMonthLoading(false);
    }
  }, [viewMonth, packageSlug, transport, rows]);

  useEffect(() => {
    void loadMonth();
  }, [loadMonth]);

  const filtered = useMemo(
    () => [...monthRows].sort((a, b) => a.date.localeCompare(b.date)),
    [monthRows],
  );

  const byDate = useMemo(() => new Map(filtered.map((r) => [r.date, r])), [filtered]);

  const calendarDays = useMemo(() => {
    const cells = buildMonthCells(viewMonth);
    return cells.map((cell) => ({
      ...cell,
      row: byDate.get(cell.iso),
    }));
  }, [viewMonth, byDate]);

  const openCount = filtered.filter((r) => r.configured && r.remaining > 0).length;
  const closedCount = filtered.filter((r) => !r.configured).length;
  const fullCount = filtered.filter((r) => r.configured && r.remaining === 0).length;

  const intro =
    description ??
    (readOnly
      ? `Angka = terpakai / kapasitas. Hari abu = belum dibuka (0 slot untuk customer).`
      : `Hari hanya bisa dibooking setelah Anda buka di kalender. Klik tanggal → atur kursi per jam jemput & jam yang ditawarkan. Angka template saat buka hari baru: ${templateSeats} (${transport}).`);

  function fillEditorForDate(iso: string) {
    const key = scheduleKey(iso, packageSlug, transport);
    const saved = overrideMap.get(key);
    if (saved) {
      setEditCapacity(String(saved.capacity));
      const pickedTimes = parseDepartureTimesInput(saved.departureTimes ?? "");
      setEditTimes(new Set(pickedTimes.length ? pickedTimes : timeOptions));
      return;
    }
    setEditCapacity(String(templateSeats));
    setEditTimes(new Set(timeOptions));
  }

  function openDayOnCalendar(iso: string) {
    if (readOnly || iso < minBookableDate) return;
    const row = byDate.get(iso);
    if (!row) return;
    setPicked(row);
    fillEditorForDate(iso);
    setMessage(null);
  }

  async function saveSchedule(input: {
    date: string;
    endDate?: string;
    capacity: number;
    departureTimes: string;
  }) {
    const res = await fetch("/api/admin/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: input.date,
        end_date: input.endDate?.trim() || undefined,
        package_slug: packageSlug,
        transport,
        capacity: input.capacity,
        departure_times: input.departureTimes,
      }),
    });
    const data = (await res.json()) as { error?: string; days?: number };
    return { ok: res.ok, data };
  }

  async function savePicked() {
    if (!picked) return;
    const cap = Number(editCapacity);
    if (!Number.isFinite(cap) || cap < 0) {
      setMessage("Kapasitas tidak valid.");
      return;
    }
    if (editTimes.size === 0) {
      setMessage("Pilih minimal satu jam jemput.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const times = [...editTimes].sort().join(",");
    const { ok, data } = await saveSchedule({
      date: picked.date,
      capacity: cap,
      departureTimes: times,
    });
    setBusy(false);
    if (!ok) {
      setMessage(data.error ?? "Gagal menyimpan.");
      return;
    }
    setMessage(`Hari ${picked.date} disimpan · ${cap} kursi/jam · ${times}`);
    void loadMonth();
    router.refresh();
  }

  async function saveBulk() {
    if (!bulkStart) return;
    const cap = Number(bulkCapacity);
    if (!Number.isFinite(cap) || cap < 0) {
      setMessage("Kapasitas tidak valid.");
      return;
    }
    if (bulkTimes.size === 0) {
      setMessage("Pilih minimal satu jam jemput untuk rentang ini.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const times = [...bulkTimes].sort().join(",");
    const { ok, data } = await saveSchedule({
      date: bulkStart,
      endDate: bulkEnd.trim() || bulkStart,
      capacity: cap,
      departureTimes: times,
    });
    setBusy(false);
    if (!ok) {
      setMessage(data.error ?? "Gagal menyimpan.");
      return;
    }
    const days = data.days ?? 1;
    setMessage(`Dibuka untuk ${days} hari · ${cap} kursi/jam · ${times}`);
    setBulkOpen(false);
    void loadMonth();
    router.refresh();
  }

  async function closeDay() {
    if (!picked) return;
    const key = scheduleKey(picked.date, packageSlug, transport);
    if (!overrideMap.has(key) && !picked.configured) {
      setMessage("Hari ini sudah tutup.");
      return;
    }
    if (!confirm(`Tutup ${picked.date}? Customer tidak bisa booking tanggal ini.`)) return;
    setBusy(true);
    const params = new URLSearchParams({
      date: picked.date,
      package_slug: packageSlug,
      transport,
    });
    const res = await fetch(`/api/admin/availability?${params}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    setBusy(false);
    if (!res.ok) {
      setMessage(
        data?.error === "Override not found"
          ? "Baris tidak ketemu di sheet (mungkin slug/tanggal beda). Cek “Jadwal tersimpan” di bawah atau hapus manual di tab availability."
          : (data?.error ?? "Gagal menutup hari."),
      );
      return;
    }
    setMessage(`${picked.date} ditutup (0 slot).`);
    setPicked(null);
    void loadMonth();
    router.refresh();
  }

  function setMonthFromParts(year: number, month: number) {
    setViewMonth(`${year}-${String(month + 1).padStart(2, "0")}`);
    setPicked(null);
  }

  const recentOverrides = useMemo(
    () =>
      overrides
        .filter((o) => o.packageSlug === packageSlug && o.transport === transport)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 12),
    [overrides, packageSlug, transport],
  );

  return (
    <div className={readOnly ? "space-y-4" : "space-y-4"}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-sans text-sm font-semibold text-charcoal">{heading}</h2>
          <p className="mt-1 max-w-2xl text-sm text-charcoal/55">{intro}</p>
        </div>
        <div className="flex rounded-lg border border-stone-200/90 bg-white p-0.5 text-sm shadow-sm">
          {(
            [
              ["calendar", "Kalender"],
              ["table", "Tabel"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`rounded-md px-3 py-1.5 font-medium ${
                view === id ? "bg-charcoal text-white" : "text-charcoal/65 hover:text-charcoal"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-stone-200/90 bg-parchment/60 px-4 py-3">
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium text-charcoal/55">Paket</span>
          <select
            className="input-admin h-10 min-w-[12rem]"
            value={packageSlug}
            onChange={(e) => {
              setPackageSlug(e.target.value);
              setPicked(null);
            }}
          >
            {packages.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium text-charcoal/55">Transport</span>
          <select
            className="input-admin h-10"
            value={transport}
            onChange={(e) => {
              setTransport(e.target.value as "shared" | "vip");
              setPicked(null);
            }}
          >
            <option value="shared">Shared</option>
            <option value="vip">VIP</option>
          </select>
        </label>
        {!readOnly ? (
          <button
            type="button"
            onClick={() => setBulkOpen((v) => !v)}
            className="ml-auto rounded-md border border-charcoal/25 bg-white px-3 py-2 text-xs font-semibold text-charcoal hover:border-gold"
          >
            {bulkOpen ? "Tutup form rentang" : "Buka banyak hari sekaligus…"}
          </button>
        ) : null}
      </div>

      {!readOnly && bulkOpen ? (
        <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <p className="font-sans text-xs font-semibold tracking-wide text-charcoal/55 uppercase">
            Buka rentang tanggal — paket & transport sama dengan kalender di atas
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
            <label className="text-xs">
              <span className="text-charcoal/55">Dari</span>
              <input
                type="date"
                className="input-admin mt-1 h-10 w-full"
                min={minBookableDate}
                value={bulkStart}
                onChange={(e) => setBulkStart(e.target.value)}
              />
            </label>
            <label className="text-xs">
              <span className="text-charcoal/55">Sampai</span>
              <input
                type="date"
                className="input-admin mt-1 h-10 w-full"
                min={bulkStart || minBookableDate}
                value={bulkEnd}
                onChange={(e) => setBulkEnd(e.target.value)}
              />
            </label>
            <label className="text-xs">
              <span className="text-charcoal/55">Kursi per jam jemput</span>
              <input
                type="number"
                min={0}
                className="input-admin mt-1 h-10 w-full"
                value={bulkCapacity}
                onChange={(e) => setBulkCapacity(e.target.value)}
              />
            </label>
          </div>
          <div className="mt-4">
            <p className="text-xs text-charcoal/55">Jam jemput yang ditawarkan</p>
            <ProductPickupTimes
              times={timeOptions}
              selected={bulkTimes}
              onChange={setBulkTimes}
              disabled={busy}
            />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void saveBulk()}
            className="mt-4 rounded-md bg-charcoal px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
          >
            {busy ? "Menyimpan…" : "Terapkan ke rentang tanggal"}
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-stone-200/90 bg-white px-3 py-2 shadow-sm">
        <button
          type="button"
          aria-label="Previous month"
          disabled={monthLoading}
          onClick={() => {
            setViewMonth((m) => addMonths(m, -1));
            setPicked(null);
          }}
          className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-200 text-lg text-charcoal hover:border-gold/40 disabled:opacity-50"
        >
          ‹
        </button>
        <label className="text-xs text-charcoal/55">
          <span className="sr-only">Month</span>
          <select
            className="input-admin h-9 min-w-[7.5rem]"
            value={monthIndex}
            onChange={(e) => {
              const year = Number.parseInt(viewMonth.slice(0, 4), 10);
              setMonthFromParts(year, Number.parseInt(e.target.value, 10));
            }}
          >
            {MONTH_LABELS.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-charcoal/55">
          <span className="sr-only">Year</span>
          <select
            className="input-admin h-9 min-w-[5rem]"
            value={viewMonth.slice(0, 4)}
            onChange={(e) => {
              setMonthFromParts(Number.parseInt(e.target.value, 10), monthIndex);
            }}
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-label="Next month"
          disabled={monthLoading}
          onClick={() => {
            setViewMonth((m) => addMonths(m, 1));
            setPicked(null);
          }}
          className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-200 text-lg text-charcoal hover:border-gold/40 disabled:opacity-50"
        >
          ›
        </button>
        <button
          type="button"
          disabled={monthLoading || viewMonth === jakartaYearMonth()}
          onClick={() => {
            setViewMonth(jakartaYearMonth());
            setPicked(null);
          }}
          className="rounded-md border border-stone-200 px-3 py-1.5 font-sans text-xs font-medium text-charcoal hover:bg-stone-50 disabled:opacity-50"
        >
          Bulan ini
        </button>
        <p className="ml-auto font-display text-base text-charcoal capitalize">{monthTitle(viewMonth)}</p>
      </div>

      <p className="text-xs text-charcoal/50">
        {monthLoading ? (
          "Memuat…"
        ) : monthError ? (
          <span className="text-red-800">{monthError}</span>
        ) : (
          <>
            {openCount} hari buka · {closedCount} tutup · {fullCount} penuh
          </>
        )}
      </p>

      <div className="flex flex-wrap gap-3 text-xs text-charcoal/55">
        <Legend swatch="bg-stone-200 ring-stone-300" label="Tutup (belum dibuka)" />
        <Legend swatch="bg-white ring-stone-200" label="Buka" />
        <Legend swatch="bg-amber-50 ring-amber-200" label="Hampir penuh" />
        <Legend swatch="bg-red-100 ring-red-200" label="Penuh" />
      </div>

      {view === "table" ? (
        <AdminTableWrap>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50/80 text-left text-xs text-charcoal/55">
                <th className="px-3 py-2.5 font-medium">Tanggal</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 font-medium">Terpakai</th>
                <th className="px-3 py-2.5 font-medium">Kapasitas/jam</th>
                <th className="px-3 py-2.5 font-medium">Sisa</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.date} className="border-b border-stone-50">
                  <td className="whitespace-nowrap px-3 py-2">{row.date}</td>
                  <td className="px-3 py-2 text-xs">
                    {!row.configured ? (
                      <span className="text-charcoal/45">Tutup</span>
                    ) : row.remaining === 0 ? (
                      <span className="font-medium text-red-700">Penuh</span>
                    ) : (
                      <span className="text-emerald-800">Buka</span>
                    )}
                  </td>
                  <td className="px-3 py-2 tabular-nums">{row.used}</td>
                  <td className="px-3 py-2 tabular-nums">{row.configured ? row.capacity : "—"}</td>
                  <td className="px-3 py-2 font-semibold tabular-nums">{row.configured ? row.remaining : 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTableWrap>
      ) : (
        <div className="rounded-lg border border-stone-200/90 bg-white p-4 shadow-sm">
          <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-charcoal/45">
            {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className={`grid grid-cols-7 gap-1 ${monthLoading ? "opacity-60" : ""}`}>
            {calendarDays.map((cell) => {
              const row = cell.row;
              const dayNum = cell.iso.slice(8);
              let tone = "bg-stone-100 text-stone-400 ring-stone-100";
              let sub = "";
              const inDataMonth = cell.inMonth;
              const editable = Boolean(inDataMonth && row && row.date >= minBookableDate);
              const selected = picked?.date === row?.date;

              if (inDataMonth && row) {
                if (!row.configured) {
                  tone = "bg-stone-200/90 text-charcoal/50 ring-stone-300";
                  sub = "Tutup";
                } else if (row.remaining === 0) {
                  tone = "bg-red-100 text-red-950 ring-red-200";
                  sub = "Penuh";
                } else if (row.remaining <= 2) {
                  tone = "bg-amber-50 text-amber-950 ring-amber-200";
                  sub = `${row.remaining} sisa`;
                } else {
                  tone = "bg-white text-charcoal ring-stone-200";
                  sub = `${row.remaining} sisa`;
                }
                if (!readOnly && editable) tone += " cursor-pointer hover:ring-gold/50";
                if (selected) tone += " ring-2 ring-charcoal";
              } else if (!inDataMonth) {
                tone = "bg-stone-50 text-stone-300 ring-stone-100";
              }

              const cellTitle = row
                ? row.configured
                  ? `${row.date}: ${row.used}/${row.capacity} terpakai`
                  : `${row.date}: belum dibuka (0 slot)`
                : cell.iso;
              const cellClass = `flex min-h-[4.25rem] flex-col rounded-md px-1 py-1.5 text-center ring-1 transition ${tone}`;
              const cellBody = (
                <>
                  <span className="text-xs font-semibold tabular-nums">{dayNum}</span>
                  {inDataMonth && row ? (
                    <span className="mt-1 text-[9px] leading-tight font-medium tabular-nums">{sub}</span>
                  ) : null}
                </>
              );
              if (readOnly || !editable || !row) {
                return (
                  <div key={cell.iso} title={cellTitle} className={cellClass}>
                    {cellBody}
                  </div>
                );
              }
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => openDayOnCalendar(cell.iso)}
                  title={cellTitle}
                  className={cellClass}
                >
                  {cellBody}
                </button>
              );
            })}
          </div>

          {!readOnly && picked ? (
            <div className="mt-4 rounded-lg border border-stone-200/90 bg-parchment/80 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-sans text-xs font-semibold tracking-wide text-charcoal/55 uppercase">
                  {picked.configured ? "Atur hari" : "Buka hari"} — {picked.date}
                </p>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    picked.configured ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-charcoal/60"
                  }`}
                >
                  {picked.configured ? "Dibuka" : "Belum dibuka"}
                </span>
              </div>
              <p className="mt-2 font-sans text-sm text-charcoal/70">
                Terpakai <strong>{picked.used}</strong>
                {picked.configured ? (
                  <>
                    {" "}
                    · kapasitas <strong>{picked.capacity}</strong>/jam · sisa <strong>{picked.remaining}</strong>
                  </>
                ) : (
                  <> · customer melihat <strong>0 slot</strong> sampai Anda simpan</>
                )}
              </p>

              <label className="mt-4 block text-sm">
                <span className="text-xs text-charcoal/55">Kursi per jam jemput</span>
                <input
                  type="number"
                  min={0}
                  className="input-admin mt-1 w-28"
                  value={editCapacity}
                  onChange={(e) => setEditCapacity(e.target.value)}
                />
              </label>

              <div className="mt-4">
                <p className="text-xs text-charcoal/55">Jam jemput untuk hari ini</p>
                <ProductPickupTimes
                  times={timeOptions}
                  selected={editTimes}
                  onChange={setEditTimes}
                  disabled={busy}
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void savePicked()}
                  className="rounded-md bg-charcoal px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {busy ? "…" : "Simpan"}
                </button>
                {picked.configured ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void closeDay()}
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900 disabled:opacity-50"
                  >
                    Tutup hari
                  </button>
                ) : null}
                <button
                  type="button"
                  className="px-2 py-2 text-xs text-charcoal/50 hover:text-charcoal"
                  onClick={() => setPicked(null)}
                >
                  Batal
                </button>
              </div>
            </div>
          ) : null}
          {!readOnly && message ? <p className="mt-3 font-sans text-sm text-gold">{message}</p> : null}
        </div>
      )}

      {!readOnly && recentOverrides.length > 0 ? (
        <details className="rounded-lg border border-stone-200/80 bg-white px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium text-charcoal">
            Jadwal tersimpan untuk paket ini ({recentOverrides.length} terbaru)
          </summary>
          <ul className="mt-3 space-y-1 font-mono text-xs text-charcoal/75">
            {recentOverrides.map((row) => (
              <li key={scheduleKey(row.date, row.packageSlug, row.transport)}>
                {row.date} · {row.packageSlug} · {row.transport} · {row.capacity}/jam ·{" "}
                {row.departureTimes || "jam default"}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

function ProductPickupTimes(props: {
  times: string[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  disabled?: boolean;
}) {
  return <PickupTimeChips {...props} />;
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded ring-1 ${swatch}`} />
      {label}
    </span>
  );
}