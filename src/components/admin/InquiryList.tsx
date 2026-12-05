"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { inquiryRowKey, type Inquiry } from "@/lib/sheets/inquiry-id";

const PAGE_SIZES = [10, 30, 50, 100, 200] as const;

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

export function InquiryList({ inquiries }: { inquiries: Inquiry[] }) {
  const router = useRouter();
  const [localInquiries, setLocalInquiries] = useState(inquiries);
  const [editMode, setEditMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [markedRead, setMarkedRead] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(10);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLocalInquiries(inquiries);
  }, [inquiries]);

  const total = localInquiries.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const rangeStart = total === 0 ? 0 : (currentPage - 1) * pageSize;
  const pageItems = localInquiries.slice(rangeStart, rangeStart + pageSize);
  const rangeEnd = rangeStart + pageItems.length;

  const pageKeys = pageItems.map((item) => inquiryRowKey(item.createdAt, item.email));

  const allSelected = pageKeys.length > 0 && pageKeys.every((key) => selected.has(key));
  const someSelected = selected.size > 0;

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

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

  async function markRead(item: Inquiry) {
    const key = inquiryRowKey(item.createdAt, item.email);
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ created_at: item.createdAt, email: item.email }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal menandai sudah dibaca.");
        return;
      }
      setMarkedRead((prev) => new Set(prev).add(key));
      router.refresh();
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setBusy(null);
    }
  }

  async function deleteSelected() {
    const picked = localInquiries.filter((item) =>
      selected.has(inquiryRowKey(item.createdAt, item.email)),
    );
    if (picked.length === 0) return;
    if (
      !window.confirm(
        `Hapus ${picked.length} inquiry dari spreadsheet? Tidak bisa dibatalkan.`,
      )
    ) {
      return;
    }

    setDeleting(true);
    setActionMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/inquiries/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          items: picked.map((item) => ({ createdAt: item.createdAt, email: item.email })),
        }),
      });
      const raw = await res.text();
      let data: {
        ok?: boolean;
        deleted?: { createdAt: string; email: string }[];
        failed?: { createdAt: string; email: string }[];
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
        (data.deleted ?? []).map((d) => inquiryRowKey(d.createdAt, d.email)),
      );

      if (!res.ok || !data.ok) {
        if (removedKeys.size > 0) {
          setLocalInquiries((prev) =>
            prev.filter((item) => !removedKeys.has(inquiryRowKey(item.createdAt, item.email))),
          );
        }
        setActionMessage((data.error ?? "Gagal menghapus.") + (removedKeys.size ? ` Terhapus: ${removedKeys.size}.` : ""));
        if (removedKeys.size > 0) router.refresh();
        return;
      }

      setLocalInquiries((prev) =>
        prev.filter((item) => !selected.has(inquiryRowKey(item.createdAt, item.email))),
      );
      setSelected(new Set());
      setEditMode(false);
      setActionMessage(`Dihapus: ${data.deleted?.length ?? picked.length} inquiry.`);
      router.refresh();
    } catch (err) {
      const hint = err instanceof Error ? err.message : "network error";
      setActionMessage(`Gagal menghapus — ${hint}`);
    } finally {
      setDeleting(false);
    }
  }

  if (localInquiries.length === 0) {
    return <p className="font-sans text-sm text-charcoal/55">No inquiries yet.</p>;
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
              aria-label="Inquiries per page"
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
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-sans text-sm text-red-900"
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
              aria-label="Select inquiries on this page"
              onChange={toggleAll}
            />
            <span className="font-sans text-xs font-medium text-charcoal/55">Select page</span>
          </li>
        ) : null}

        {pageItems.map((item, index) => {
          const key = inquiryRowKey(item.createdAt, item.email);
          const number = rangeStart + index + 1;
          const isNew = item.status !== "read" && !markedRead.has(key);
          const isChecked = selected.has(key);
          return (
            <li
              key={key}
              className={`px-4 py-4 ${isNew ? "bg-gold/5" : ""} ${editMode && isChecked ? "bg-amber-50/60" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                {editMode ? (
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 shrink-0 rounded border-stone-300"
                    checked={isChecked}
                    aria-label={`Select ${item.name}`}
                    onChange={() => toggleOne(key)}
                  />
                ) : null}
                <span className="w-8 shrink-0 pt-0.5 text-right font-sans text-xs font-semibold tabular-nums text-charcoal/45">
                  {number}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-sans text-sm font-semibold">{item.name}</span>
                    {isNew && !editMode ? (
                      <span className="rounded bg-gold/20 px-2 py-0.5 font-sans text-[9px] font-bold tracking-widest text-charcoal uppercase">
                        New
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 font-sans text-xs text-charcoal/55">
                    {item.email}
                    {item.phone ? ` · ${item.phone}` : ""} · {item.locale.toUpperCase()}
                  </p>
                  <p className="mt-2 font-sans text-sm leading-relaxed text-charcoal/80">{item.message}</p>
                  <p className="mt-2 font-sans text-[10px] text-charcoal/45">{item.createdAt}</p>
                </div>
                {isNew && !editMode ? (
                  <button
                    type="button"
                    disabled={busy === key}
                    onClick={() => markRead(item)}
                    className="shrink-0 border border-charcoal px-3 py-1.5 font-sans text-[10px] font-semibold tracking-widest text-charcoal uppercase disabled:opacity-50"
                  >
                    Mark read
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Inquiry pages">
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