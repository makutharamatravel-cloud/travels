"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { LanguageDefinition } from "@/lib/i18n/languages";
import { isNativeLanguage } from "@/lib/i18n/languages";

type Tone = "header" | "overlay";

type Props = {
  visitorLang: string;
  enabled: readonly LanguageDefinition[];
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

export function LocaleSwitcher({
  visitorLang,
  enabled,
  defaultCode,
  ariaLabel,
  tone = "header",
  compact = false,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  const current = useMemo(
    () => enabled.find((l) => l.code === visitorLang) ?? enabled[0],
    [enabled, visitorLang],
  );

  async function pick(nextCode: string) {
    if (nextCode === visitorLang || busy) return;
    setBusy(true);
    setOpen(false);
    try {
      const res = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: nextCode }),
      });
      const data = (await res.json()) as { ok?: boolean };
      if (!res.ok || !data.ok) return;

      const wasTranslate = !isNativeLanguage(visitorLang);
      const willTranslate = !isNativeLanguage(nextCode);
      const needsFullReload = wasTranslate || willTranslate;

      if (needsFullReload) {
        window.location.reload();
        return;
      }

      startTransition(() => router.refresh());
    } finally {
      setBusy(false);
    }
  }

  if (!current || enabled.length <= 1) return null;

  return (
    <div className="relative">
      <button
        type="button"
        disabled={busy}
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1 rounded border px-2 py-1 font-sans text-[10px] font-semibold uppercase transition-colors disabled:opacity-60 ${
          compact ? "min-w-0 tracking-[0.04em]" : "min-w-[4.5rem] gap-1.5 tracking-[0.06em]"
        } ${toneClass[tone]}`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
      >
        {compact ? (
          <span aria-hidden className="text-[11px] leading-none text-charcoal/55">
            🌐
          </span>
        ) : (
          <span aria-hidden className="text-sm leading-none">
            {current.flag}
          </span>
        )}
        <span className={compact ? "" : "max-w-[5rem] truncate"}>{current.code}</span>
        <span className="text-charcoal/45" aria-hidden>
          ▾
        </span>
      </button>

      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 cursor-default bg-transparent"
            aria-label="Close"
            onClick={() => setOpen(false)}
          />
          <ul
            className="absolute right-0 z-50 mt-1 max-h-64 w-52 overflow-auto border border-stone-200 bg-parchment py-1 shadow-lg"
            role="listbox"
          >
            {enabled.map((lang) => {
              const active = lang.code === visitorLang;
              return (
                <li key={lang.code} role="option" aria-selected={active}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => pick(lang.code)}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left font-sans text-xs transition-colors hover:bg-stone-100 ${
                      active ? "bg-stone-100/80 font-semibold text-charcoal" : "text-charcoal/80"
                    }`}
                  >
                    <span aria-hidden>{lang.flag}</span>
                    <span className="flex-1">{lang.nativeLabel}</span>
                    {lang.code === defaultCode ? (
                      <span className="text-[9px] tracking-wide text-gold uppercase">default</span>
                    ) : null}
                    {!isNativeLanguage(lang.code) ? (
                      <span className="text-[8px] text-charcoal/40" title="Auto-translated">
                        GT
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}