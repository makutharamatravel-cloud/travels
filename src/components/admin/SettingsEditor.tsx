"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

const SUGGESTED = [
  "site_name",
  "currency",
  "shared_guests_per_day",
  "vip_cars_per_day",
  "usd_to_idr_rate",
  "vip_upgrade_usd",
  "child_price_percent",
  "payment_bank",
  "payment_account_name",
  "payment_number",
];

export function SettingsEditor({ settings }: { settings: Record<string, string> }) {
  const router = useRouter();
  const keys = useMemo(() => {
    const merged = new Set([...SUGGESTED, ...Object.keys(settings)]);
    return [...merged].sort();
  }, [settings]);

  const [values, setValues] = useState<Record<string, string>>(() => ({ ...settings }));
  const [newKey, setNewKey] = useState("");
  const [newVal, setNewVal] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: values }),
    });
    setBusy(false);
    if (!res.ok) {
      setMessage("Gagal menyimpan settings.");
      return;
    }
    setMessage("Settings tersimpan ke Sheet.");
    router.refresh();
  }

  function addKey() {
    const k = newKey.trim();
    if (!k || values[k] !== undefined) return;
    setValues((v) => ({ ...v, [k]: newVal }));
    setNewKey("");
    setNewVal("");
  }

  return (
    <div className="max-w-xl space-y-4 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
      <p className="text-sm text-charcoal/55">
        Key–value di tab <strong>settings</strong>. Dipakai kapasitas, nama situs, kurs, dll.
      </p>
      <ul className="space-y-3">
        {keys.map((key) => (
          <li key={key}>
            <label className="block text-sm">
              <span className="font-mono text-xs text-charcoal/60">{key}</span>
              <input
                className="input-admin mt-1 w-full"
                value={values[key] ?? settings[key] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
              />
            </label>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-end gap-2 border-t border-stone-100 pt-4">
        <input
          className="input-admin"
          placeholder="key baru"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
        />
        <input
          className="input-admin min-w-[8rem] flex-1"
          placeholder="value"
          value={newVal}
          onChange={(e) => setNewVal(e.target.value)}
        />
        <button type="button" onClick={addKey} className="rounded-md border px-3 py-2 text-sm">
          Tambah baris
        </button>
      </div>
      {message ? <p className="text-sm text-gold">{message}</p> : null}
      <button
        type="button"
        disabled={busy}
        onClick={save}
        className="rounded-md bg-charcoal px-4 py-2 text-sm text-white disabled:opacity-60"
      >
        {busy ? "Menyimpan…" : "Simpan semua"}
      </button>
    </div>
  );
}