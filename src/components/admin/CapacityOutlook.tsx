"use client";

import { useMemo, useState } from "react";
import type { OccupancyResult } from "@/lib/booking/occupancy";
import { AdminTableWrap } from "@/components/admin/admin-ui";

type PackageOption = { slug: string; name: string };

type ViewMode = "table" | "calendar";

function startOfWeek(iso: string): Date {
  const d = new Date(`${iso}T12:00:00`);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(12, 0, 0, 0);
  return d;
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function CapacityOutlook({
  rows,
  packages,
  dayCount,
}: {
  rows: OccupancyResult[];
  packages: PackageOption[];
  dayCount: number;
}) {
  const [view, setView] = useState<ViewMode>("calendar");
  const [packageSlug, setPackageSlug] = useState(packages[0]?.slug ?? "");
  const [transport, setTransport] = useState<"shared" | "vip">("shared");

  const filtered = useMemo(
    () =>
      rows
        .filter((r) => r.packageSlug === packageSlug && r.transport === transport)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [rows, packageSlug, transport],
  );

  const byDate = useMemo(() => new Map(filtered.map((r) => [r.date, r])), [filtered]);

  const today = filtered[0]?.date ?? toIso(new Date());
  const weekStart = startOfWeek(today);
  const calendarDays = useMemo(() => {
    const cells: { iso: string; inRange: boolean; row?: OccupancyResult }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = addDays(weekStart, i);
      const iso = toIso(d);
      const row = byDate.get(iso);
      const inRange = Boolean(row);
      cells.push({ iso, inRange, row });
    }
    return cells;
  }, [byDate, weekStart]);

  const fullCount = filtered.filter((r) => r.remaining === 0).length;

  return (
    <div className="mt-10 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-sans text-sm font-semibold text-charcoal">Booking outlook</h2>
          <p className="mt-1 max-w-xl text-sm text-charcoal/55">
            Full = customer cannot book this date ({transport.toUpperCase()}, selected package). Based on live
            orders + overrides.
          </p>
        </div>
        <div className="flex rounded-lg border border-stone-200/90 bg-white p-0.5 text-sm shadow-sm">
          {(
            [
              ["calendar", "Calendar"],
              ["table", "Table"],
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

      <div className="flex flex-wrap gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-xs text-charcoal/55">Package</span>
          <select
            className="input-admin min-w-[12rem]"
            value={packageSlug}
            onChange={(e) => setPackageSlug(e.target.value)}
          >
            {packages.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-charcoal/55">Transport</span>
          <select
            className="input-admin"
            value={transport}
            onChange={(e) => setTransport(e.target.value as "shared" | "vip")}
          >
            <option value="shared">Shared</option>
            <option value="vip">VIP</option>
          </select>
        </label>
        <p className="self-end text-xs text-charcoal/50">
          Next {dayCount} days · <span className="font-semibold text-red-700">{fullCount} full</span>
        </p>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-charcoal/55">
        <Legend swatch="bg-red-100 ring-red-200" label="Full (0 left)" />
        <Legend swatch="bg-amber-50 ring-amber-200" label="Almost full (≤2)" />
        <Legend swatch="bg-white ring-stone-200" label="Open" />
        <Legend swatch="bg-stone-100 text-stone-400 ring-stone-100" label="Outside range" />
      </div>

      {view === "table" ? (
        <AdminTableWrap>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50/80 text-left text-xs text-charcoal/55">
                <th className="px-3 py-2.5 font-medium">Date</th>
                <th className="px-3 py-2.5 font-medium">Used</th>
                <th className="px-3 py-2.5 font-medium">Capacity</th>
                <th className="px-3 py-2.5 font-medium">Left</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.date} className="border-b border-stone-50">
                  <td className="whitespace-nowrap px-3 py-2">{row.date}</td>
                  <td className="px-3 py-2 tabular-nums">{row.used}</td>
                  <td className="px-3 py-2 tabular-nums">{row.capacity}</td>
                  <td
                    className={`px-3 py-2 font-semibold tabular-nums ${
                      row.remaining === 0 ? "text-red-700" : row.remaining <= 2 ? "text-amber-800" : ""
                    }`}
                  >
                    {row.remaining}
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {row.remaining === 0 ? (
                      <span className="font-medium text-red-700">Full — blocked for customers</span>
                    ) : row.remaining <= 2 ? (
                      <span className="text-amber-800">Almost full</span>
                    ) : (
                      <span className="text-charcoal/45">Open</span>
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
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell) => {
              const row = cell.row;
              const dayNum = cell.iso.slice(8);
              let tone = "bg-stone-100 text-stone-400 ring-stone-100";
              let sub = "";
              if (cell.inRange && row) {
                if (row.remaining === 0) {
                  tone = "bg-red-100 text-red-950 ring-red-200";
                  sub = "Full";
                } else if (row.remaining <= 2) {
                  tone = "bg-amber-50 text-amber-950 ring-amber-200";
                  sub = `${row.remaining} left`;
                } else {
                  tone = "bg-white text-charcoal ring-stone-200";
                  sub = `${row.remaining} left`;
                }
              }
              return (
                <div
                  key={cell.iso}
                  title={
                    row
                      ? `${row.date}: ${row.used}/${row.capacity} used, ${row.remaining} left`
                      : cell.iso
                  }
                  className={`flex min-h-[4.25rem] flex-col rounded-md px-1 py-1.5 text-center ring-1 ${tone}`}
                >
                  <span className="text-xs font-semibold tabular-nums">{dayNum}</span>
                  {cell.inRange && row ? (
                    <span className="mt-1 text-[9px] leading-tight font-medium">{sub}</span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded ring-1 ${swatch}`} />
      {label}
    </span>
  );
}