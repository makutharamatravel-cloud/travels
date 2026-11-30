"use client";

import { useMemo, useState } from "react";
import type { Row } from "./guest-favorites-utils";
import { sortPopularRows } from "./guest-favorites-utils";

export function GuestFavoritesOrderPanel({
  rows,
  busy,
  onSaveOrder,
}: {
  rows: Row[];
  busy: boolean;
  onSaveOrder: (orderedSlugs: string[]) => Promise<void>;
}) {
  const serverOrder = useMemo(
    () => sortPopularRows(rows).map((r) => r.slug).filter(Boolean) as string[],
    [rows],
  );
  const [pendingOrder, setPendingOrder] = useState<string[] | null>(null);
  const orderedSlugs = pendingOrder ?? serverOrder;
  const [dragSlug, setDragSlug] = useState<string | null>(null);

  const rowBySlug = (slug: string) => rows.find((r) => r.slug === slug);

  function moveSlug(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= orderedSlugs.length || to >= orderedSlugs.length) {
      return;
    }
    const base = pendingOrder ?? serverOrder;
    const next = [...base];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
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
        <h2 className="font-sans text-sm font-semibold text-charcoal">Urutan di homepage</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-charcoal/55">
          Paket dengan <strong>Tampil di home</strong> aktif muncul di sini. Tarik kartu untuk mengubah urutan (1 =
          paling kiri). Hanya <strong>3 kartu pertama</strong> yang tampil di blok Guest favorites.
        </p>
      </header>

      {orderedSlugs.length === 0 ? (
        <p className="rounded-md border border-dashed border-stone-200 bg-stone-50 px-4 py-8 text-center text-sm text-charcoal/50">
          Belum ada paket aktif di home. Buka tab <strong>Edit paket</strong>, pilih paket, lalu nyalakan{" "}
          <strong>Tampil di home</strong> dan simpan.
        </p>
      ) : (
        <ol className="space-y-2">
          {orderedSlugs.map((slug, index) => {
            const row = rowBySlug(slug);
            const title = row?.title_en || row?.title_id || slug;
            const onHome = index < 3;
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
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    onHome ? "bg-gold text-charcoal" : "bg-stone-200 text-charcoal/60"
                  }`}
                >
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-charcoal">{title}</p>
                  <p className="truncate font-mono text-[10px] text-charcoal/45">{slug}</p>
                </div>
                <span className="shrink-0 text-[10px] font-medium tracking-wide text-charcoal/45 uppercase">
                  {onHome ? "Tampil" : "Cadangan"}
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