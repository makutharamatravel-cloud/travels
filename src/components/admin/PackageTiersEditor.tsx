"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ADULT_TIER_CODES, ADULT_TIER_LABELS } from "@/lib/pricing/tier-codes";
import type { AdultTierCode } from "@/lib/pricing/tier-codes";
import { parseIdrAmount } from "@/lib/pricing/parse-idr";
import { discountVersusBase, formatDiscountPercent } from "@/lib/pricing/tier-prices";

type SlugOption = { slug: string; title: string };

type ExtraDraft = {
  code: string;
  label: string;
  minPax: string;
  maxPax: string;
  priceIdr: string;
};

type TierDraft = {
  adult: Record<AdultTierCode, string>;
  childFlatIdr: string;
  extras: ExtraDraft[];
};

function emptyDraft(): TierDraft {
  return {
    adult: Object.fromEntries(ADULT_TIER_CODES.map((c) => [c, ""])) as Record<AdultTierCode, string>,
    childFlatIdr: "",
    extras: [],
  };
}

function discountLabel(baseRaw: string, priceRaw: string, isBase: boolean): string {
  if (isBase) return "Harga dasar";
  const percent = discountVersusBase(parseIdrAmount(baseRaw), parseIdrAmount(priceRaw));
  if (percent == null) return "—";
  if (percent === 0) return "0%";
  return formatDiscountPercent(percent);
}

function formatIdrDisplay(raw: string): string {
  const n = parseIdrAmount(raw);
  if (n <= 0) return raw;
  return new Intl.NumberFormat("id-ID").format(n);
}

export function PackageTiersEditor({ packages }: { packages: SlugOption[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState(packages[0]?.slug ?? "");
  const [draft, setDraft] = useState<TierDraft>(emptyDraft);
  const [baseline, setBaseline] = useState<TierDraft>(emptyDraft);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newLabel, setNewLabel] = useState("");
  const [newMin, setNewMin] = useState("");
  const [newMax, setNewMax] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch("/api/admin/package-tiers")
      .then((r) => r.json())
      .then((data: { tiersBySlug?: Record<string, { adult: Partial<Record<AdultTierCode, string>>; childFlatIdr: string; extras?: ExtraDraft[] }> }) => {
        if (cancelled) return;
        const row = data.tiersBySlug?.[selected];
        if (!row) {
          const blank = emptyDraft();
          setDraft(blank);
          setBaseline(structuredClone(blank));
          setEditing(false);
          return;
        }
        const adult = emptyDraft().adult;
        for (const code of ADULT_TIER_CODES) {
          adult[code] = row.adult?.[code] ?? "";
        }
        const next: TierDraft = {
          adult,
          childFlatIdr: row.childFlatIdr ?? "",
          extras: row.extras ?? [],
        };
        const snapshot = structuredClone(next);
        setDraft(snapshot);
        setBaseline(structuredClone(snapshot));
        setEditing(false);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  async function save() {
    if (!selected) return;
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/package-tiers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        package_slug: selected,
        adult: draft.adult,
        child_flat_idr: draft.childFlatIdr,
        extras: draft.extras,
      }),
    });
    setBusy(false);
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Gagal menyimpan tier.");
      return;
    }
    setMessage("Tier IDR tersimpan. Website mengonversi ke mata uang tamu otomatis.");
    setBaseline(structuredClone(draft));
    setEditing(false);
    router.refresh();
  }

  function cancelEdit() {
    setDraft(structuredClone(baseline));
    setEditing(false);
    setAddError(null);
    setNewLabel("");
    setNewMin("");
    setNewMax("");
    setNewPrice("");
    setMessage(null);
  }

  function addExtra() {
    const label = newLabel.trim();
    const minAdults = Number.parseInt(newMin, 10);
    const maxRaw = newMax.trim();
    const maxAdults = maxRaw ? Number.parseInt(maxRaw, 10) : null;
    const price = parseIdrAmount(newPrice);
    if (!label || !Number.isFinite(minAdults) || minAdults < 1 || price <= 0) {
      setAddError("Isi nama tier, pax awal, dan harga.");
      return;
    }
    if (maxAdults != null && (!Number.isFinite(maxAdults) || maxAdults < minAdults)) {
      setAddError("Pax akhir harus sama atau lebih besar dari pax awal.");
      return;
    }
    setDraft((prev) => ({
      ...prev,
      extras: [
        ...prev.extras,
        {
          code: `custom_${Date.now().toString(36)}`,
          label,
          minPax: String(minAdults),
          maxPax: maxAdults == null ? "" : String(maxAdults),
          priceIdr: String(price),
        },
      ],
    }));
    setNewLabel("");
    setNewMin("");
    setNewMax("");
    setNewPrice("");
    setAddError(null);
  }

  return (
    <section className="space-y-4 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Harga tier (IDR)</h2>
          <p className="mt-1 text-sm text-charcoal/55">
            Harga ini yang dipakai di kartu tur dan saat tamu memesan. Diskon dihitung otomatis dari harga 1 pax.
          </p>
        </div>
        {!loading && !editing ? (
          <button
            type="button"
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-charcoal hover:border-charcoal/40"
            disabled={!selected}
            onClick={() => {
              setMessage(null);
              setEditing(true);
            }}
          >
            Edit
          </button>
        ) : null}
      </div>

      <label className="block text-sm">
        <span className="font-mono text-xs text-charcoal/60">package_slug</span>
        <select
          className="input-admin mt-1 w-full max-w-md"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          {packages.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.title || p.slug}
            </option>
          ))}
        </select>
      </label>

      {loading ? (
        <p className="text-sm text-charcoal/50">Memuat tier…</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-left text-xs text-charcoal/55">
                <th className="py-2 pr-4 font-medium">Tier dewasa</th>
                <th className="py-2 pr-4 font-medium">IDR / orang</th>
                <th className="py-2 font-medium">Diskon dari 1 pax</th>
              </tr>
            </thead>
            <tbody>
              {ADULT_TIER_CODES.map((code) => (
                <tr key={code} className="border-b border-stone-100">
                  <td className="py-2 pr-4 text-charcoal/80">{ADULT_TIER_LABELS[code]}</td>
                  <td className="py-2 pr-4">
                    {editing ? (
                      <>
                        <input
                          className="input-admin w-full max-w-[200px] font-mono text-sm"
                          inputMode="numeric"
                          placeholder="1600000"
                          value={draft.adult[code]}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              adult: { ...prev.adult, [code]: e.target.value.replace(/[^\d]/g, "") },
                            }))
                          }
                        />
                        {draft.adult[code] ? (
                          <span className="mt-1 block text-xs text-charcoal/45">
                            Rp {formatIdrDisplay(draft.adult[code])}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <span className="font-mono text-sm text-charcoal">
                        {draft.adult[code] ? `Rp ${formatIdrDisplay(draft.adult[code])}` : "—"}
                      </span>
                    )}
                  </td>
                  <td className="py-2 text-sm font-medium text-charcoal/70">
                    {discountLabel(draft.adult.solo, draft.adult[code], code === "solo")}
                  </td>
                </tr>
              ))}
              {draft.extras.map((extra) => (
                <tr key={extra.code} className="border-b border-stone-100">
                  <td className="py-2 pr-4 text-charcoal/80">
                    {extra.label}
                    <span className="mt-0.5 block text-[11px] text-charcoal/45">
                      {extra.minPax}–{extra.maxPax || "…"} pax
                    </span>
                  </td>
                  <td className="py-2 pr-4">
                    {editing ? (
                      <>
                        <input
                          className="input-admin w-full max-w-[200px] font-mono text-sm"
                          inputMode="numeric"
                          value={extra.priceIdr}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              extras: prev.extras.map((row) =>
                                row.code === extra.code
                                  ? { ...row, priceIdr: e.target.value.replace(/[^\d]/g, "") }
                                  : row,
                              ),
                            }))
                          }
                        />
                        {extra.priceIdr ? (
                          <span className="mt-1 block text-xs text-charcoal/45">
                            Rp {formatIdrDisplay(extra.priceIdr)}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <span className="font-mono text-sm text-charcoal">
                        {extra.priceIdr ? `Rp ${formatIdrDisplay(extra.priceIdr)}` : "—"}
                      </span>
                    )}
                  </td>
                  <td className="py-2">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-charcoal/70">
                        {discountLabel(draft.adult.solo, extra.priceIdr, false)}
                      </span>
                      {editing ? (
                        <button
                          type="button"
                          className="text-xs text-red-800 hover:underline"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              extras: prev.extras.filter((row) => row.code !== extra.code),
                            }))
                          }
                        >
                          Hapus
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-3 pr-4 font-medium text-charcoal">Anak (flat semua tier)</td>
                <td className="py-3 pr-4">
                  {editing ? (
                    <input
                      className="input-admin w-full max-w-[200px] font-mono text-sm"
                      inputMode="numeric"
                      placeholder="300000"
                      value={draft.childFlatIdr}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          childFlatIdr: e.target.value.replace(/[^\d]/g, ""),
                        }))
                      }
                    />
                  ) : (
                    <span className="font-mono text-sm text-charcoal">
                      {draft.childFlatIdr ? `Rp ${formatIdrDisplay(draft.childFlatIdr)}` : "—"}
                    </span>
                  )}
                </td>
                <td className="py-3 text-sm text-charcoal/40">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {editing ? (
      <div className="rounded-lg border border-dashed border-stone-300 p-4">
        <p className="text-sm font-medium text-charcoal">Tambah tier baru</p>
        <p className="mt-1 text-xs text-charcoal/50">
          Untuk jumlah tamu di luar tier bawaan. Diskon tetap dihitung dari harga 1 pax. Simpan tier setelah menambah.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm">
            <span className="text-xs text-charcoal/55">Nama</span>
            <input
              className="input-admin mt-1 w-full"
              value={newLabel}
              placeholder="20–30 pax"
              onChange={(e) => setNewLabel(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs text-charcoal/55">Pax awal</span>
            <input
              className="input-admin mt-1 w-full"
              inputMode="numeric"
              value={newMin}
              placeholder="20"
              onChange={(e) => setNewMin(e.target.value.replace(/[^\d]/g, ""))}
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs text-charcoal/55">Pax akhir (kosong = ke atas)</span>
            <input
              className="input-admin mt-1 w-full"
              inputMode="numeric"
              value={newMax}
              placeholder="30"
              onChange={(e) => setNewMax(e.target.value.replace(/[^\d]/g, ""))}
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs text-charcoal/55">IDR / orang</span>
            <input
              className="input-admin mt-1 w-full font-mono"
              inputMode="numeric"
              value={newPrice}
              placeholder="750000"
              onChange={(e) => setNewPrice(e.target.value.replace(/[^\d]/g, ""))}
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className="rounded-md border border-stone-300 px-3 py-2 text-sm" onClick={addExtra}>
            Tambah tier
          </button>
          {addError ? <p className="text-sm text-red-800">{addError}</p> : null}
        </div>
      </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {editing ? (
          <>
            <button
              type="button"
              className="btn-admin-primary"
              disabled={busy || !selected}
              onClick={() => void save()}
            >
              {busy ? "Menyimpan…" : "Simpan tier"}
            </button>
            <button
              type="button"
              className="rounded-md border border-stone-300 px-3 py-2 text-sm"
              disabled={busy}
              onClick={cancelEdit}
            >
              Batal
            </button>
          </>
        ) : null}
        {message ? <p className="text-sm text-charcoal/70">{message}</p> : null}
      </div>
    </section>
  );
}