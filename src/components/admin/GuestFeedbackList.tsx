"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { GuestFeedbackAdminRow } from "@/lib/sheets/guest-feedback";

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "new", label: "New (awaiting review)" },
  { value: "reviewed", label: "Reviewed" },
  { value: "published", label: "Published on site" },
  { value: "rejected", label: "Hidden on site" },
];

function rowKey(item: GuestFeedbackAdminRow): string {
  return `${item.id}::${item.createdAt}`;
}

export function GuestFeedbackList({ items }: { items: GuestFeedbackAdminRow[] }) {
  const router = useRouter();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<Record<string, string>>({});

  const drafts = useMemo(() => {
    const map: Record<string, string> = { ...draftStatus };
    for (const item of items) {
      const key = rowKey(item);
      if (map[key] === undefined) map[key] = item.status;
    }
    return map;
  }, [items, draftStatus]);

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

  if (items.length === 0) {
    return <p className="font-sans text-sm text-charcoal/55">No guest reviews yet.</p>;
  }

  return (
    <>
      {error ? (
        <p
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-900"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200/90 bg-white shadow-sm">
        {items.map((item) => {
          const key = rowKey(item);
          const isNew = item.status === "new";
          const stars = "★".repeat(item.rating) + "☆".repeat(5 - item.rating);
          const selected = drafts[key] ?? item.status;
          const dirty = selected !== item.status;
          const busy = busyKey === key;

          return (
            <li key={key} className={`px-4 py-4 ${isNew ? "bg-gold/5" : ""}`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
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

                <div className="flex w-full shrink-0 flex-col gap-2 sm:w-52">
                  <span className="font-sans text-[9px] font-semibold tracking-[0.16em] text-charcoal/50 uppercase">
                    Status on site
                  </span>
                  <select
                    className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 font-sans text-sm text-charcoal outline-none focus:border-charcoal"
                    value={selected}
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
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}