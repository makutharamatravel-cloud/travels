"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Inquiry } from "@/lib/sheets/inquiries";

export function InquiryList({ inquiries }: { inquiries: Inquiry[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function markRead(item: Inquiry) {
    const key = `${item.createdAt}|${item.email}`;
    setBusy(key);
    await fetch("/api/admin/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ created_at: item.createdAt, email: item.email }),
    });
    setBusy(null);
    router.refresh();
  }

  if (inquiries.length === 0) {
    return <p className="font-sans text-sm text-charcoal/55">No inquiries yet.</p>;
  }

  return (
    <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200/90 bg-white shadow-sm">
      {inquiries.map((item) => {
        const key = `${item.createdAt}|${item.email}`;
        const isNew = item.status !== "read";
        return (
          <li key={key} className={`px-4 py-4 ${isNew ? "bg-gold/5" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-sans text-sm font-semibold">{item.name}</span>
                  {isNew ? (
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
              {isNew ? (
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
  );
}