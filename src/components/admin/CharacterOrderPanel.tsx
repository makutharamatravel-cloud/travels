"use client";

import { useMemo, useState } from "react";

type Row = Record<string, string>;

function isShown(active: string | undefined): boolean {
  const v = (active ?? "").trim().toLowerCase();
  if (!v) return true;
  return v !== "false" && v !== "0" && v !== "no" && v !== "off" && v !== "salah";
}

function sortCharacters(rows: Row[]): Row[] {
  return [...rows].sort((a, b) => {
    const ao = Number.parseInt(a.sort_order || "999", 10) || 999;
    const bo = Number.parseInt(b.sort_order || "999", 10) || 999;
    if (ao !== bo) return ao - bo;
    return (a.nama || a.slug || "").localeCompare(b.nama || b.slug || "");
  });
}

export function CharacterOrderPanel({
  rows,
  busy,
  onSaveOrder,
}: {
  rows: Row[];
  busy: boolean;
  onSaveOrder: (orderedSlugs: string[]) => Promise<void>;
}) {
  const serverOrder = useMemo(
    () => sortCharacters(rows).map((row) => row.slug).filter(Boolean),
    [rows],
  );
  const [pendingOrder, setPendingOrder] = useState<string[] | null>(null);
  const orderedSlugs = pendingOrder ?? serverOrder;
  const [dragSlug, setDragSlug] = useState<string | null>(null);

  const bySlug = (slug: string) => rows.find((row) => row.slug === slug);

  function moveSlug(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= orderedSlugs.length || to >= orderedSlugs.length) return;
    const base = pendingOrder ?? serverOrder;
    const next = [...base];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    setPendingOrder(next);
  }

  function onDrop(targetIndex: number) {
    if (!dragSlug) return;
    const from = orderedSlugs.indexOf(dragSlug);
    if (from >= 0) moveSlug(from, targetIndex);
    setDragSlug(null);
  }

  return (
    <div className="space-y-4 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
      <header>
        <h2 className="font-sans text-sm font-semibold text-charcoal">Urutan wayang</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-charcoal/55">
          Nomor 1 tampil paling awal di halaman Wayang dan di menu karakter. Tarik baris untuk mengubah urutan.
          Karakter yang dimatikan tetap bisa diurutkan, tapi tidak muncul untuk pengunjung.
        </p>
      </header>

      {orderedSlugs.length === 0 ? (
        <p className="rounded-md border border-dashed border-stone-200 bg-stone-50 px-4 py-8 text-center text-sm text-charcoal/50">
          Belum ada wayang. Tambahkan di tab <strong>Edit wayang</strong>.
        </p>
      ) : (
        <ol className="space-y-2">
          {orderedSlugs.map((slug, index) => {
            const row = bySlug(slug);
            if (!row) return null;
            const shown = isShown(row.active);
            return (
              <li
                key={slug}
                draggable={!busy}
                onDragStart={() => setDragSlug(slug)}
                onDragEnd={() => setDragSlug(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => onDrop(index)}
                className={`flex cursor-grab items-center gap-3 rounded-lg border px-3 py-2.5 active:cursor-grabbing ${
                  dragSlug === slug ? "border-gold bg-gold/5 opacity-80" : "border-stone-200 bg-stone-50/50"
                }`}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-charcoal/10 font-mono text-xs font-bold text-charcoal"
                  aria-hidden
                >
                  ⋮⋮
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold text-xs font-bold text-charcoal">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-charcoal">{row.nama || slug}</p>
                  <p className="truncate font-mono text-[10px] text-charcoal/45">{slug}</p>
                </div>
                <span className={`shrink-0 text-[10px] font-medium ${shown ? "text-charcoal/70" : "text-charcoal/40"}`}>
                  {shown ? "Tampil" : "Disembunyi"}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <button
        type="button"
        disabled={busy || orderedSlugs.length === 0}
        onClick={async () => {
          await onSaveOrder(orderedSlugs);
          setPendingOrder(null);
        }}
        className="rounded-md bg-charcoal px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {busy ? "Menyimpan…" : "Simpan urutan"}
      </button>
    </div>
  );
}
