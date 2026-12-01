"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { PrefSelectMenu } from "@/components/PrefSelectMenu";
import type { CurrencyDefinition } from "@/lib/currency/currencies";

type Tone = "header" | "overlay";

type Props = {
  visitorCurrency: string;
  enabled: readonly CurrencyDefinition[];
  defaultCode: string;
  ariaLabel: string;
  tone?: Tone;
  compact?: boolean;
};

const toneClass: Record<Tone, string> = {
  header:
    "border-stone-300/80 bg-parchment/80 text-charcoal hover:border-charcoal/40",
  overlay: "border-white/25 bg-white/95 text-charcoal shadow-sm hover:border-white",
};

export function CurrencySwitcher({
  visitorCurrency,
  enabled,
  defaultCode,
  ariaLabel,
  tone = "header",
  compact = false,
}: Props) {
  const router = useRouter();
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  const current = useMemo(
    () => enabled.find((c) => c.code === visitorCurrency) ?? enabled[0],
    [enabled, visitorCurrency],
  );

  async function pick(nextCode: string) {
    if (nextCode === visitorCurrency || busy) return;
    setBusy(true);
    setOpen(false);
    try {
      const res = await fetch("/api/currency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency: nextCode }),
      });
      const data = (await res.json()) as { ok?: boolean };
      if (!res.ok || !data.ok) return;
      startTransition(() => router.refresh());
    } finally {
      setBusy(false);
    }
  }

  if (!current || enabled.length <= 1) return null;

  return (
    <div className="relative">
      <button
        ref={anchorRef}
        type="button"
        disabled={busy}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-center gap-0.5 rounded-md border font-sans text-[10px] font-semibold uppercase leading-none transition-colors disabled:opacity-60 ${
          compact
            ? "h-9 w-[3.35rem] shrink-0 tracking-[0.04em]"
            : "min-w-[4.5rem] gap-1.5 px-2 py-1 tracking-[0.06em]"
        } ${toneClass[tone]}`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
      >
        {compact ? null : (
          <span aria-hidden className="text-[11px] leading-none text-gold">
            ◆
          </span>
        )}
        <span className={compact ? "" : "max-w-[5rem] truncate"}>{current.code}</span>
        <span className="text-charcoal/45" aria-hidden>
          ▾
        </span>
      </button>

      <PrefSelectMenu open={open} onClose={() => setOpen(false)} anchorRef={anchorRef}>
        {enabled.map((cur) => {
          const active = cur.code === visitorCurrency;
          return (
            <li key={cur.code} role="option" aria-selected={active}>
              <button
                type="button"
                disabled={busy}
                onClick={() => pick(cur.code)}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left font-sans text-xs transition-colors hover:bg-stone-100 ${
                  active ? "bg-stone-100/80 font-semibold text-charcoal" : "text-charcoal/80"
                }`}
              >
                <span className="w-8 font-mono text-[11px] text-gold">{cur.symbol}</span>
                <span className="flex-1">{cur.code}</span>
                {cur.code === defaultCode ? (
                  <span className="text-[9px] tracking-wide text-gold uppercase">default</span>
                ) : null}
              </button>
            </li>
          );
        })}
      </PrefSelectMenu>
    </div>
  );
}