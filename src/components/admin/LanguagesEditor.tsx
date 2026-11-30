"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LANGUAGE_CATALOG, type LanguageDefinition } from "@/lib/i18n/languages";
import {
  SETTINGS_DEFAULT_KEY,
  SETTINGS_ENABLED_KEY,
  SETTINGS_ORDER_KEY,
  serializeLanguageSettings,
} from "@/lib/i18n/language-config-settings";

type Props = {
  settings: Record<string, string>;
};

function parseList(raw: string | undefined, fallback: string[]): string[] {
  if (!raw?.trim()) return fallback;
  return raw
    .split("|")
    .map((s) => s.trim().toLowerCase())
    .filter((code) => LANGUAGE_CATALOG.some((l) => l.code === code));
}

export function LanguagesEditor({ settings }: Props) {
  const router = useRouter();
  const initialEnabled = parseList(
    settings[SETTINGS_ENABLED_KEY] ?? settings.locales_enabled,
    ["en", "id"],
  );
  const initialOrder = parseList(settings[SETTINGS_ORDER_KEY] ?? settings.locales_order, initialEnabled);
  const initialDefault =
    settings[SETTINGS_DEFAULT_KEY]?.trim().toLowerCase() ||
    settings.locale_default?.trim().toLowerCase() ||
    "en";

  const [enabled, setEnabled] = useState<Set<string>>(() => new Set(initialEnabled));
  const [order, setOrder] = useState<string[]>(() => {
    const merged = [...initialOrder];
    for (const c of initialEnabled) if (!merged.includes(c)) merged.push(c);
    return merged;
  });
  const [defaultCode, setDefaultCode] = useState(
    initialEnabled.includes(initialDefault) ? initialDefault : initialEnabled[0] ?? "en",
  );
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState("");

  const catalogByCode = useMemo(
    () => new Map(LANGUAGE_CATALOG.map((l) => [l.code, l])),
    [],
  );

  const orderedEnabled: LanguageDefinition[] = order
    .filter((c) => enabled.has(c))
    .map((c) => catalogByCode.get(c)!)
  const unordered = [...enabled].filter((c) => !order.includes(c));
  for (const c of unordered) {
    const def = catalogByCode.get(c);
    if (def) orderedEnabled.push(def);
  }

  function toggle(code: string, on: boolean) {
    setEnabled((prev) => {
      const next = new Set(prev);
      if (on) {
        next.add(code);
        setOrder((o) => (o.includes(code) ? o : [...o, code]));
      } else {
        if (next.size <= 1) {
          setMessage("Minimal satu bahasa harus aktif.");
          return prev;
        }
        next.delete(code);
        if (defaultCode === code) {
          const fallback = [...next][0];
          if (fallback) setDefaultCode(fallback);
        }
      }
      return next;
    });
    setMessage(null);
  }

  function move(code: string, dir: -1 | 1) {
    setOrder((prev) => {
      const visible = prev.filter((c) => enabled.has(c));
      const idx = visible.indexOf(code);
      if (idx < 0) return prev;
      const swap = idx + dir;
      if (swap < 0 || swap >= visible.length) return prev;
      const nextVisible = [...visible];
      [nextVisible[idx], nextVisible[swap]] = [nextVisible[swap]!, nextVisible[idx]!];
      const tail = prev.filter((c) => !enabled.has(c));
      return [...nextVisible, ...tail];
    });
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const payload = serializeLanguageSettings({
        defaultCode,
        enabledCodes: [...enabled],
        orderCodes: order.filter((c) => enabled.has(c)),
      });
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: payload }),
      });
      if (!res.ok) {
        setMessage("Gagal menyimpan. Periksa koneksi Sheet.");
        return;
      }
      setMessage("Konfigurasi bahasa tersimpan. Pengunjung langsung melihat perubahan setelah refresh.");
      router.refresh();
    } catch {
      setMessage("Gagal menyimpan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
      <p className="text-sm text-charcoal/60">
        Katalog mengikuti bahasa yang didukung <strong>Google Translate</strong> (±100+). Aktifkan subset untuk
        dropdown pengunjung. <strong>English</strong> & <strong>Indonesia</strong> = terjemahan asli di kode; sisanya
        otomatis via Google Translate.
      </p>

      <fieldset>
        <legend className="text-xs font-semibold tracking-wide text-charcoal/50 uppercase">
          Default untuk pengunjung baru
        </legend>
        <select
          className="input-admin mt-2"
          value={defaultCode}
          onChange={(e) => setDefaultCode(e.target.value)}
        >
          {[...enabled].map((code) => (
            <option key={code} value={code}>
              {catalogByCode.get(code)?.nativeLabel ?? code}
            </option>
          ))}
        </select>
      </fieldset>

      <div>
        <p className="text-xs font-semibold tracking-wide text-charcoal/50 uppercase">Bahasa aktif & urutan</p>
        <ul className="mt-3 divide-y divide-stone-100 border border-stone-200">
          {orderedEnabled.map((lang, idx) => (
            <li key={lang.code} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
              <input
                type="checkbox"
                checked={enabled.has(lang.code)}
                onChange={(e) => toggle(lang.code, e.target.checked)}
              />
              <span className="text-lg">{lang.flag}</span>
              <div className="min-w-[8rem] flex-1">
                <p className="text-sm font-medium text-charcoal">{lang.nativeLabel}</p>
                <p className="text-xs text-charcoal/50">
                  {lang.code}
                  {lang.kind === "translate" ? " · Google Translate" : " · Native"}
                </p>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  className="rounded border px-2 py-1 text-xs"
                  disabled={idx === 0}
                  onClick={() => move(lang.code, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="rounded border px-2 py-1 text-xs"
                  disabled={idx === orderedEnabled.length - 1}
                  onClick={() => move(lang.code, 1)}
                >
                  ↓
                </button>
              </div>
            </li>
          ))}
        </ul>

        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-charcoal/70">
            Tambah bahasa lain dari katalog ({LANGUAGE_CATALOG.length} bahasa — setara Google Translate)
          </summary>
          <input
            type="search"
            value={catalogQuery}
            onChange={(e) => setCatalogQuery(e.target.value)}
            placeholder="Cari nama atau kode (mis. ru, thai)…"
            className="input-admin mt-3 w-full"
          />
          <ul className="mt-2 grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
            {LANGUAGE_CATALOG.filter((l) => {
              if (enabled.has(l.code)) return false;
              const q = catalogQuery.trim().toLowerCase();
              if (!q) return true;
              return (
                l.code.includes(q) ||
                l.nativeLabel.toLowerCase().includes(q) ||
                l.englishLabel.toLowerCase().includes(q)
              );
            }).map((lang) => (
              <li key={lang.code}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded border border-dashed border-stone-300 px-2 py-1.5 text-left text-xs hover:border-gold"
                  onClick={() => toggle(lang.code, true)}
                >
                  <span>{lang.flag}</span>
                  {lang.nativeLabel}
                </button>
              </li>
            ))}
          </ul>
        </details>
      </div>

      {message ? <p className="text-sm text-gold">{message}</p> : null}
      <button
        type="button"
        disabled={busy}
        onClick={save}
        className="rounded-md bg-charcoal px-4 py-2 text-sm text-white disabled:opacity-60"
      >
        {busy ? "Menyimpan…" : "Simpan bahasa"}
      </button>
    </div>
  );
}