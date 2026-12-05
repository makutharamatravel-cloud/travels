"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  feedbackRowKey,
  type GuestFeedbackAdminRow,
} from "@/lib/sheets/guest-feedback-id";

const PAGE_SIZES = [10, 20, 50, 100, 200] as const;

function pageWindow(page: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const items: (number | "…")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(total - 1, page + 1);
  if (start > 2) items.push("…");
  for (let n = start; n <= end; n += 1) items.push(n);
  if (end < total - 1) items.push("…");
  items.push(total);
  return items;
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "new", label: "New (awaiting review)" },
  { value: "reviewed", label: "Reviewed" },
  { value: "published", label: "Published on site" },
  { value: "rejected", label: "Hidden on site" },
];

function rowKey(item: GuestFeedbackAdminRow): string {
  return feedbackRowKey(item.id, item.createdAt);
}

export function GuestFeedbackList({ items }: { items: GuestFeedbackAdminRow[] }) {
  const router = useRouter();
  const [localItems, setLocalItems] = useState(items);
  const [editMode, setEditMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<Record<string, string>>({});
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(10);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLocalItems(items);
  }, [items]);

  const total = localItems.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const rangeStart = total === 0 ? 0 : (currentPage - 1) * pageSize;
  const pageItems = localItems.slice(rangeStart, rangeStart + pageSize);
  const rangeEnd = rangeStart + pageItems.length;
  const pageKeys = pageItems.map((item) => rowKey(item));
  const allSelected = pageKeys.length > 0 && pageKeys.every((key) => selected.has(key));
  const someSelected = selected.size > 0;

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const drafts = useMemo(() => {
    const map: Record<string, string> = { ...draftStatus };
    for (const item of localItems) {
      const key = rowKey(item);
      if (map[key] === undefined) map[key] = item.status;
    }
    return map;
  }, [localItems, draftStatus]);

  function toggleEdit() {
    setEditMode((on) => {
      if (on) setSelected(new Set());
      return !on;
    });
    setActionMessage(null);
  }

  function toggleOne(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        for (const key of pageKeys) next.delete(key);
      } else {
        for (const key of pageKeys) next.add(key);
      }
      return next;
    });
  }

  function changePageSize(nextSize: (typeof PAGE_SIZES)[number]) {
    setPageSize(nextSize);
    setPage(1);
  }

  async function applyStatus(item: GuestFeedbackAdminRow) {
    const key = rowKey(item);
    const next = drafts[key] ?? item.status;
    if (next === item.status) return;

    setBusyKey(key);
    setError(null);
    try {
      const res = await fetch("/api/admin/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, status: next, created_at: item.createdAt }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? `Could not update (HTTP ${res.status}).`);
        return;
      }
      setDraftStatus((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      router.refresh();
    } catch {
      setError("Network error — try again.");
    } finally {
      setBusyKey(null);
    }
  }

  async function deleteSelected() {
    const picked = localItems.filter((item) => selected.has(rowKey(item)));
    if (picked.length === 0) return;
    if (
      !window.confirm(
        `Hapus ${picked.length} review dari spreadsheet? Hilang juga dari halaman tour. Tidak bisa dibatalkan.`,
      )
    ) {
      return;
    }

    setDeleting(true);
    setActionMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/feedback/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          items: picked.map((item) => ({ id: item.id, createdAt: item.createdAt })),
        }),
      });
      const raw = await res.text();
      let data: {
        ok?: boolean;
        deleted?: { id: string; createdAt: string }[];
        failed?: { id: string; createdAt: string }[];
        error?: string;
      } = {};
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        setActionMessage(
          res.ok
            ? "Respons server tidak valid."
            : `Gagal (${res.status}): ${raw.slice(0, 160) || res.statusText}`,
        );
        return;
      }

      const removedKeys = new Set(
        (data.deleted ?? []).map((d) => feedbackRowKey(d.id, d.createdAt)),
      );

      if (!res.ok || !data.ok) {
        if (removedKeys.size > 0) {
          setLocalItems((prev) => prev.filter((item) => !removedKeys.has(rowKey(item))));
        }
        setActionMessage(
          (data.error ?? "Gagal menghapus.") +
            (removedKeys.size ? ` Terhapus: ${removedKeys.size}.` : ""),
        );
        if (removedKeys.size > 0) router.refresh();
        return;
      }

      setLocalItems((prev) => prev.filter((item) => !selected.has(rowKey(item))));
      setSelected(new Set());
      setEditMode(false);
      setActionMessage(`Dihapus: ${data.deleted?.length ?? picked.length} review.`);
      router.refresh();
    } catch (err) {
      const hint = err instanceof Error ? err.message : "network error";
      setActionMessage(`Gagal menghapus — ${hint}`);
    } finally {
      setDeleting(false);
    }
  }

  if (localItems.length === 0) {
    return <p className="font-sans text-sm text-charcoal/55">No guest reviews yet.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 font-sans text-xs text-charcoal/60">
            View
            <select
              value={pageSize}
              onChange={(event) => changePageSize(Number(event.target.value) as (typeof PAGE_SIZES)[number])}
              className="rounded-md border border-stone-200 bg-white px-2 py-1.5 font-sans text-xs text-charcoal"
              aria-label="Reviews per page"
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <p className="font-sans text-xs tabular-nums text-charcoal/50">
            {rangeStart + 1}–{rangeEnd} of {total}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        {editMode ? (
          <>
            <button
              type="button"
              onClick={() => void deleteSelected()}
              disabled={!someSelected || deleting}
              className="rounded-md border border-red-300 bg-red-50 px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.16em] text-red-800 uppercase hover:bg-red-100 disabled:opacity-50"
            >
              {deleting ? "Menghapus…" : `Delete selected (${selected.size})`}
            </button>
            <button
              type="button"
              onClick={toggleEdit}
              disabled={deleting}
              className="rounded-md border border-stone-200 bg-white px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal uppercase hover:bg-stone-50"
            >
              Selesai
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={toggleEdit}
            className="rounded-md border border-charcoal/25 bg-white px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal uppercase hover:bg-stone-50"
          >
            Edit
          </button>
        )}
        </div>
      </div>

      {actionMessage ? (
        <p className="font-sans text-sm text-charcoal/70" role="status">
          {actionMessage}
        </p>
      ) : null}

      {error ? (
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-900"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200/90 bg-white shadow-sm">
        {editMode ? (
          <li className="flex items-center gap-3 border-b border-stone-100 bg-stone-50/80 px-4 py-2">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-stone-300"
              checked={allSelected}
              aria-label="Select reviews on this page"
              onChange={toggleAll}
            />
            <span className="font-sans text-xs font-medium text-charcoal/55">Select page</span>
          </li>
        ) : null}

        {pageItems.map((item, index) => {
          const key = rowKey(item);
          const number = rangeStart + index + 1;
          const isNew = item.status === "new";
          const stars = "★".repeat(item.rating) + "☆".repeat(5 - item.rating);
          const selectedStatus = drafts[key] ?? item.status;
          const dirty = selectedStatus !== item.status;
          const busy = busyKey === key;
          const isChecked = selected.has(key);

          return (
            <li
              key={key}
              className={`px-4 py-4 ${isNew ? "bg-gold/5" : ""} ${editMode && isChecked ? "bg-amber-50/60" : ""}`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 flex-1 gap-3">
                  {editMode ? (
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 shrink-0 rounded border-stone-300"
                      checked={isChecked}
                      aria-label={`Select review by ${item.name}`}
                      onChange={() => toggleOne(key)}
                    />
                  ) : null}
                  <span className="w-8 shrink-0 pt-0.5 text-right font-sans text-xs font-semibold tabular-nums text-charcoal/45">
                    {number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-sans text-sm font-semibold text-charcoal">{item.name}</span>
                      <span className="font-sans text-sm text-gold">{stars}</span>
                      {isNew ? (
                        <span className="rounded bg-gold/20 px-2 py-0.5 font-sans text-[9px] font-bold tracking-widest text-charcoal uppercase">
                          New
                        </span>
                      ) : (
                        <span className="font-sans text-[9px] tracking-widest text-charcoal/45 uppercase">
                          {item.status}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-[10px] text-charcoal/50">{item.id}</p>
                    <p className="mt-1 font-sans text-xs text-charcoal/55">
                      {item.tourSlug}
                      {item.email ? ` · ${item.email}` : ""}
                      {item.tourDate ? ` · tour ${item.tourDate}` : ""}
                      {item.locale ? ` · ${item.locale.toUpperCase()}` : ""}
                    </p>
                    <p className="mt-2 font-sans text-sm leading-relaxed text-charcoal/80">{item.body}</p>
                    <p className="mt-2 font-sans text-[10px] text-charcoal/45">{item.createdAt}</p>
                  </div>
                </div>

                {!editMode ? (
                  <div className="flex w-full shrink-0 flex-col gap-2 sm:w-52">
                    <span className="font-sans text-[9px] font-semibold tracking-[0.16em] text-charcoal/50 uppercase">
                      Status on site
                    </span>
                    <select
                      className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 font-sans text-sm text-charcoal outline-none focus:border-charcoal"
                      value={selectedStatus}
                      disabled={busy}
                      onChange={(event) =>
                        setDraftStatus((prev) => ({ ...prev, [key]: event.target.value }))
                      }
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy || !dirty}
                      onClick={(event) => {
                        event.stopPropagation();
                        void applyStatus(item);
                      }}
                      className="border border-charcoal bg-charcoal px-3 py-2 font-sans text-[10px] font-semibold tracking-widest text-parchment uppercase disabled:border-stone-200 disabled:bg-stone-100 disabled:text-stone-400"
                    >
                      {busy ? "Saving…" : "Apply"}
                    </button>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Review pages">
        <p className="font-sans text-xs text-charcoal/50">
          Page {currentPage} of {totalPages}
        </p>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
            className="rounded-md border border-stone-200 bg-white px-3 py-1.5 font-sans text-xs text-charcoal hover:bg-stone-50 disabled:opacity-40"
          >
            Prev
          </button>
          {pageWindow(currentPage, totalPages).map((item, index) =>
            item === "…" ? (
              <span key={`gap-${index}`} className="px-1 font-sans text-xs text-charcoal/40">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => setPage(item)}
                aria-current={item === currentPage ? "page" : undefined}
                className={`flex h-8 min-w-8 items-center justify-center rounded-md border px-2 font-sans text-xs tabular-nums ${
                  item === currentPage
                    ? "border-charcoal bg-charcoal text-white"
                    : "border-stone-200 bg-white text-charcoal hover:bg-stone-50"
                }`}
              >
                {item}
              </button>
            ),
          )}
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(currentPage + 1)}
            className="rounded-md border border-stone-200 bg-white px-3 py-1.5 font-sans text-xs text-charcoal hover:bg-stone-50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </nav>
    </div>
  );
}