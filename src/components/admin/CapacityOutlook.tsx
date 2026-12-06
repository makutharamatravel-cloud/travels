"use client";

import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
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
  const [editTimes, setEditTimes] = useState<Set<string>>(() => new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkStart, setBulkStart] = useState(minBookableDate);
  const [bulkEnd, setBulkEnd] = useState("");
  const [bulkTimes, setBulkTimes] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [editingSaved, setEditingSaved] = useState<string | null>(null);
  const [savedEditTimes, setSavedEditTimes] = useState<Set<string>>(() => new Set());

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

  useEffect(() => {
    setBulkTimes(new Set(timeOptions));
  }, [timeOptions]);

  useEffect(() => {
    setEditingSaved(null);
  }, [packageSlug, transport]);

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

  const openCount = filtered.filter((r) => r.configured && r.used === 0).length;
  const bookedCount = filtered.filter((r) => r.configured && r.used > 0).length;
  const closedCount = filtered.filter((r) => !r.configured).length;

  const intro =
    description ??
    (readOnly
      ? `Masih buka = belum ada booking. Emas = sudah ada booking. Abu = belum dibuka admin.`
      : `Klik tanggal, lalu pilih jam yang dibuka. Kapasitas kursi tidak dihitung. Customer melihat: masih buka, sudah ada booking, atau belum dibuka admin.`);

  function fillEditorForDate(iso: string) {
    const key = scheduleKey(iso, packageSlug, transport);
    const saved = overrideMap.get(key);
    if (saved) {
      const pickedTimes = parseDepartureTimesInput(saved.departureTimes ?? "");
      setEditTimes(new Set(pickedTimes.length ? pickedTimes : timeOptions));
      return;
    }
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
    if (editTimes.size === 0) {
      setMessage("Pilih minimal satu jam jemput.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const times = [...editTimes].sort().join(",");
    const { ok, data } = await saveSchedule({
      date: picked.date,
      capacity: 1,
      departureTimes: times,
    });
    setBusy(false);
    if (!ok) {
      setMessage(data.error ?? "Gagal menyimpan.");
      return;
    }
    setMessage(`Hari ${picked.date} dibuka · ${times}`);
    void loadMonth();
    router.refresh();
  }

  async function saveBulk() {
    if (!bulkStart) return;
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
      capacity: 1,
      departureTimes: times,
    });
    setBusy(false);
    if (!ok) {
      setMessage(data.error ?? "Gagal menyimpan.");
      return;
    }
    const days = data.days ?? 1;
    setMessage(`Dibuka untuk ${days} hari · ${times}`);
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
        .sort((a, b) => b.date.localeCompare(a.date)),
    [overrides, packageSlug, transport],
  );

  function savedTimesLabel(raw: string | undefined): string {
    const times = parseDepartureTimesInput(raw ?? "");
    return times.length > 0 ? times.join(", ") : "Jam default";
  }

  function beginEditSaved(row: OverrideRow) {
    const key = scheduleKey(row.date, row.packageSlug, row.transport);
    const times = parseDepartureTimesInput(row.departureTimes ?? "");
    setEditingSaved(key);
    setSavedEditTimes(new Set(times.length > 0 ? times : timeOptions));
    setMessage(null);
  }

  async function saveSaved(row: OverrideRow) {
    if (savedEditTimes.size === 0) {
      setMessage("Pilih minimal satu jam jemput.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const times = [...savedEditTimes].sort().join(",");
    const { ok, data } = await saveSchedule({
      date: row.date,
      capacity: 1,
      departureTimes: times,
    });
    setBusy(false);
    if (!ok) {
      setMessage(data.error ?? "Gagal menyimpan.");
      return;
    }
    setEditingSaved(null);
    setMessage(`Jadwal ${row.date} diperbarui · ${times}`);
    void loadMonth();
    router.refresh();
  }

  async function deleteSaved(row: OverrideRow) {
    if (!confirm(`Hapus jadwal ${row.date}? Customer tidak bisa booking tanggal ini.`)) return;
    setBusy(true);
    setMessage(null);
    const params = new URLSearchParams({
      date: row.date,
      package_slug: row.packageSlug,
      transport: row.transport,
    });
    const res = await fetch(`/api/admin/availability?${params}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    setBusy(false);
    if (!res.ok) {
      setMessage(data?.error ?? "Gagal menghapus jadwal.");
      return;
    }
    const key = scheduleKey(row.date, row.packageSlug, row.transport);
    if (editingSaved === key) setEditingSaved(null);
    if (picked?.date === row.date) setPicked(null);
    setMessage(`Jadwal ${row.date} dihapus.`);
    void loadMonth();
    router.refresh();
  }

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
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:max-w-xl">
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
            {openCount} masih buka · {bookedCount} sudah ada booking · {closedCount} belum dibuka
          </>
        )}
      </p>

      <div className="flex flex-wrap gap-3 text-xs text-charcoal/55">
        <Legend swatch="bg-white ring-stone-200" label="Masih buka" />
        <Legend swatch="bg-gold/30 ring-gold/40" label="Sudah ada booking" />
        <Legend swatch="bg-stone-200 ring-stone-300" label="Belum dibuka admin" />
      </div>

      {view === "table" ? (
        <AdminTableWrap>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50/80 text-left text-xs text-charcoal/55">
                <th className="px-3 py-2.5 font-medium">Tanggal</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.date} className="border-b border-stone-50">
                  <td className="whitespace-nowrap px-3 py-2">{row.date}</td>
                  <td className="px-3 py-2 text-xs">
                    {!row.configured ? (
                      <span className="text-charcoal/45">Belum dibuka admin</span>
                    ) : row.used > 0 ? (
                      <span className="font-medium text-charcoal">Sudah ada booking</span>
                    ) : (
                      <span className="text-emerald-800">Masih buka</span>
                    )}
                  </td>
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
                  sub = "Belum dibuka";
                } else if (row.used > 0) {
                  tone = "bg-gold/15 text-charcoal ring-gold/40";
                  sub = "Ada booking";
                } else {
                  tone = "bg-white text-charcoal ring-stone-200";
                  sub = "Masih buka";
                }
                if (!readOnly && editable) tone += " cursor-pointer hover:ring-gold/50";
                if (selected) tone += " ring-2 ring-charcoal";
              } else if (!inDataMonth) {
                tone = "bg-stone-50 text-stone-300 ring-stone-100";
              }

              const cellTitle = row
                ? row.configured
                  ? row.used > 0
                    ? `${row.date}: sudah ada booking`
                    : `${row.date}: masih buka`
                  : `${row.date}: belum dibuka admin`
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
                    !picked.configured
                      ? "bg-stone-200 text-charcoal/60"
                      : picked.used > 0
                        ? "bg-gold/20 text-charcoal"
                        : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  {picked.configured
                    ? picked.used > 0
                      ? "Sudah ada booking"
                      : "Masih buka"
                    : "Belum dibuka"}
                </span>
              </div>
              <p className="mt-2 font-sans text-sm text-charcoal/70">
                {picked.configured
                  ? picked.used > 0
                    ? "Sudah ada booking pada hari ini. Jam yang Anda simpan tetap bisa dipesan."
                    : "Belum ada booking. Pilih jam yang customer bisa pilih."
                  : "Customer melihat hari ini sebagai belum dibuka sampai Anda simpan jamnya."}
              </p>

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
        <section className="rounded-lg border border-stone-200/80 bg-white px-4 py-3 text-sm">
          <h3 className="font-medium text-charcoal">
            Jadwal tersimpan untuk paket ini ({recentOverrides.length})
          </h3>
          <div className="mt-3 max-h-96 overflow-auto">
            <table className="min-w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 bg-white text-xs text-charcoal/55">
                <tr className="border-b border-stone-200">
                  <th className="py-2 pr-4 font-medium">Tanggal</th>
                  <th className="py-2 pr-4 font-medium">Paket</th>
                  <th className="py-2 pr-4 font-medium">Mobil</th>
                  <th className="py-2 pr-4 font-medium">Jam</th>
                  <th className="py-2 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {recentOverrides.map((row) => {
                  const key = scheduleKey(row.date, row.packageSlug, row.transport);
                  const editing = editingSaved === key;
                  return (
                    <Fragment key={key}>
                      <tr className="border-b border-stone-100">
                        <td className="py-2 pr-4 font-mono text-xs tabular-nums">{row.date}</td>
                        <td className="py-2 pr-4 font-mono text-xs">{row.packageSlug}</td>
                        <td className="py-2 pr-4 capitalize">{row.transport}</td>
                        <td className="py-2 pr-4 font-mono text-xs">{savedTimesLabel(row.departureTimes)}</td>
                        <td className="py-2">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => beginEditSaved(row)}
                              className="rounded-md border border-stone-300 px-2.5 py-1 text-xs font-medium text-charcoal hover:border-charcoal/40 disabled:opacity-50"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void deleteSaved(row)}
                              className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-50 disabled:opacity-50"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                      {editing ? (
                        <tr className="border-b border-stone-100 bg-parchment/70">
                          <td colSpan={5} className="px-2 py-3">
                            <p className="text-xs text-charcoal/55">Ubah jam untuk {row.date}</p>
                            <div className="mt-2">
                              <ProductPickupTimes
                                times={timeOptions}
                                selected={savedEditTimes}
                                onChange={setSavedEditTimes}
                                disabled={busy}
                              />
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void saveSaved(row)}
                                className="rounded-md bg-charcoal px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                              >
                                {busy ? "Menyimpan…" : "Simpan jadwal"}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setEditingSaved(null)}
                                className="px-2 py-1.5 text-xs text-charcoal/55 hover:text-charcoal"
                              >
                                Batal
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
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