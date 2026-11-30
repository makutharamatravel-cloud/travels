"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CURRENCY_CATALOG, type CurrencyDefinition } from "@/lib/currency/currencies";
import {
  SETTINGS_DEFAULT_KEY,
  SETTINGS_ENABLED_KEY,
  SETTINGS_ORDER_KEY,
  serializeCurrencySettings,
} from "@/lib/currency/currency-config-settings";

type Props = {
  settings: Record<string, string>;
};

function parseList(raw: string | undefined, fallback: string[]): string[] {
  if (!raw?.trim()) return fallback;
  return raw
    .split("|")
    .map((s) => s.trim().toUpperCase())
    .filter((code) => CURRENCY_CATALOG.some((c) => c.code === code));
}

export function CurrenciesEditor({ settings }: Props) {
  const router = useRouter();
  const initialEnabled = parseList(settings[SETTINGS_ENABLED_KEY], ["IDR", "USD"]);
  const initialOrder = parseList(settings[SETTINGS_ORDER_KEY], initialEnabled);
  const initialDefault = (settings[SETTINGS_DEFAULT_KEY]?.trim().toUpperCase() || "IDR");

  const [enabled, setEnabled] = useState<Set<string>>(() => new Set(initialEnabled));
  const [order, setOrder] = useState<string[]>(() => {
    const merged = [...initialOrder];
    for (const c of initialEnabled) if (!merged.includes(c)) merged.push(c);
    return merged;
  });
  const [defaultCode, setDefaultCode] = useState(
    initialEnabled.includes(initialDefault) ? initialDefault : initialEnabled[0] ?? "IDR",
  );
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState("");

  const catalogByCode = useMemo(
    () => new Map(CURRENCY_CATALOG.map((c) => [c.code, c])),
    [],
  );

  const orderedEnabled: CurrencyDefinition[] = order
    .filter((c) => enabled.has(c))
    .map((c) => catalogByCode.get(c)!)
    .filter(Boolean);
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
          setMessage("Minimal satu mata uang harus aktif.");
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
      const payload = serializeCurrencySettings({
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
      setMessage("Mata uang tersimpan. Dropdown header akan ter-update setelah refresh.");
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
        Katalog <strong>ISO 4217</strong> ({CURRENCY_CATALOG.length} kode). Aktifkan subset untuk dropdown header
        pengunjung. Harga tour di sheet diasumsikan <strong>USD</strong>; tampilan dikonversi ke cookie pengunjung.
        Kurs di tab <strong>settings</strong>: <code className="text-xs">usd_to_idr_rate</code> (IDR) dan opsional{" "}
        <code className="text-xs">currency_fx_rates</code> (mis. <code className="text-xs">EUR:0.92|SGD:1.34</code> =
        satuan asing per 1 USD).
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
              {catalogByCode.get(code)?.label ?? code}
            </option>
          ))}
        </select>
      </fieldset>

      <div>
        <p className="text-xs font-semibold tracking-wide text-charcoal/50 uppercase">Mata uang aktif & urutan</p>
        <ul className="mt-3 divide-y divide-stone-100 border border-stone-200">
          {orderedEnabled.map((cur, idx) => (
            <li key={cur.code} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
              <input
                type="checkbox"
                checked={enabled.has(cur.code)}
                onChange={(e) => toggle(cur.code, e.target.checked)}
              />
              <span className="w-10 font-mono text-sm text-gold">{cur.symbol}</span>
              <div className="min-w-[8rem] flex-1">
                <p className="text-sm font-medium text-charcoal">{cur.label}</p>
                <p className="text-xs text-charcoal/50">{cur.code}</p>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  className="rounded border px-2 py-1 text-xs"
                  disabled={idx === 0}
                  onClick={() => move(cur.code, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="rounded border px-2 py-1 text-xs"
                  disabled={idx === orderedEnabled.length - 1}
                  onClick={() => move(cur.code, 1)}
                >
                  ↓
                </button>
              </div>
            </li>
          ))}
        </ul>

        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-charcoal/70">
            Tambah mata uang dari katalog ({CURRENCY_CATALOG.length} kode)
          </summary>
          <input
            type="search"
            value={catalogQuery}
            onChange={(e) => setCatalogQuery(e.target.value)}
            placeholder="Cari nama atau kode (mis. jpy, euro)…"
            className="input-admin mt-3 w-full"
          />
          <ul className="mt-2 grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
            {CURRENCY_CATALOG.filter((c) => {
              if (enabled.has(c.code)) return false;
              const q = catalogQuery.trim().toLowerCase();
              if (!q) return true;
              return (
                c.code.toLowerCase().includes(q) ||
                c.label.toLowerCase().includes(q) ||
                c.symbol.toLowerCase().includes(q)
              );
            }).map((cur) => (
              <li key={cur.code}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded border border-dashed border-stone-300 px-2 py-1.5 text-left text-xs hover:border-gold"
                  onClick={() => toggle(cur.code, true)}
                >
                  <span className="font-mono text-gold">{cur.symbol}</span>
                  {cur.code} — {cur.label}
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
        {busy ? "Menyimpan…" : "Simpan mata uang"}
      </button>
    </div>
  );
}