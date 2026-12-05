"use client";

import { useState } from "react";

export function PackageFeaturesField({
  items,
  onChange,
  disabled,
  label = "Yang termasuk dalam paket",
  hint = "Tambah poin satu per satu — tampil sebagai bullet di halaman journey.",
  placeholder = "Contoh: Private guide",
}: {
  items: string[];
  onChange: (items: string[]) => void;
  disabled?: boolean;
  label?: string;
  hint?: string;
  placeholder?: string;
}) {
  const [pending, setPending] = useState("");

  function addItem() {
    const value = pending.trim();
    if (!value) return;
    onChange([...items, value]);
    setPending("");
  }

  return (
    <div className="sm:col-span-2">
      <p className="text-xs text-charcoal/55">{label}</p>
      <p className="mt-0.5 text-[11px] text-charcoal/45">{hint}</p>
      <ul className="mt-2 space-y-2">
        {items.map((item, index) => (
          <li key={`${index}-${item}`} className="flex gap-2">
            <input
              className="input-admin min-w-0 flex-1"
              value={item}
              disabled={disabled}
              onChange={(e) => {
                const next = [...items];
                next[index] = e.target.value;
                onChange(next);
              }}
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              className="shrink-0 rounded-md border border-red-200 px-2.5 py-2 text-xs text-red-800 hover:bg-red-50 disabled:opacity-40"
            >
              Hapus
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <input
          className="input-admin min-w-0 flex-1"
          value={pending}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => setPending(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addItem();
            }
          }}
        />
        <button
          type="button"
          disabled={disabled || !pending.trim()}
          onClick={addItem}
          className="shrink-0 rounded-md border border-stone-300 px-3 py-2 text-xs font-medium text-charcoal hover:bg-stone-50 disabled:opacity-40"
        >
          + Tambah
        </button>
      </div>
    </div>
  );
}