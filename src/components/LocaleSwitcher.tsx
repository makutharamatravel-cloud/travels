"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { PrefSelectMenu } from "@/components/PrefSelectMenu";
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
  const anchorRef = useRef<HTMLButtonElement>(null);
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
        {compact ? (
          <svg
            viewBox="0 0 24 24"
            className="h-3 w-3 shrink-0 text-gold"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden
          >
            <circle cx="12" cy="12" r="9" />
            <path
              strokeLinecap="round"
              d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9s1.3-6.3 3.9-9z"
            />
          </svg>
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

      <PrefSelectMenu open={open} onClose={() => setOpen(false)} anchorRef={anchorRef}>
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
      </PrefSelectMenu>
    </div>
  );
}