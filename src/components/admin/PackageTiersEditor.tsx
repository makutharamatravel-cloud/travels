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

function parseDiscountInput(raw: string): number | null {
  const normalized = raw.trim().replace("%", "").replace(/\s/g, "").replace(",", ".");
  if (!normalized || normalized === ".") return null;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0 || n >= 100) return null;
  return n;
}

function formatDiscountInput(percent: number): string {
  const rounded = Math.round(percent * 100) / 100;
  return rounded.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function discountInputValue(baseRaw: string, priceRaw: string): string {
  const percent = discountVersusBase(parseIdrAmount(baseRaw), parseIdrAmount(priceRaw));
  if (percent == null) return "";
  if (percent <= 0) return "0";
  return formatDiscountInput(percent);
}

function priceFromDiscount(baseRaw: string, percent: number): string {
  const base = parseIdrAmount(baseRaw);
  return String(Math.max(1, Math.round(base * (1 - percent / 100))));
}

function sanitizeDiscount(raw: string): string {
  const cleaned = raw.replace("%", "").replace(/[^\d.,]/g, "");
  const sep = cleaned.search(/[.,]/);
  if (sep === -1) return cleaned;
  return cleaned.slice(0, sep + 1) + cleaned.slice(sep + 1).replace(/[.,]/g, "").slice(0, 2);
}

function formatIdrDisplay(raw: string): string {
  const n = parseIdrAmount(raw);
  if (n <= 0) return raw;
  return new Intl.NumberFormat("id-ID").format(n);
}

function toDraft(source: {
  adult?: Partial<Record<AdultTierCode, string>>;
  childFlatIdr?: string;
  extras?: ExtraDraft[];
}): TierDraft {
  const adult = emptyDraft().adult;
  for (const code of ADULT_TIER_CODES) adult[code] = source.adult?.[code] ?? "";
  return {
    adult,
    childFlatIdr: source.childFlatIdr ?? "",
    extras: (source.extras ?? []).map((extra) => ({ ...extra })),
  };
}

function draftHasPrice(draft: TierDraft): boolean {
  if (parseIdrAmount(draft.childFlatIdr) > 0) return true;
  if (draft.extras.some((extra) => parseIdrAmount(extra.priceIdr) > 0)) return true;
  return ADULT_TIER_CODES.some((code) => parseIdrAmount(draft.adult[code]) > 0);
}

/** Empty packages keep every standard row. A saved price list hides rows that were deleted. */
function hiddenFor(draft: TierDraft): { adult: AdultTierCode[]; child: boolean } {
  if (!draftHasPrice(draft)) return { adult: [], child: false };
  return {
    adult: ADULT_TIER_CODES.filter((code) => parseIdrAmount(draft.adult[code]) <= 0),
    child: parseIdrAmount(draft.childFlatIdr) <= 0,
  };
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
  const [hiddenAdult, setHiddenAdult] = useState<AdultTierCode[]>([]);
  const [hideChild, setHideChild] = useState(false);
  const [defaultTiers, setDefaultTiers] = useState<TierDraft | null>(null);
  const [discountEdit, setDiscountEdit] = useState<{ key: string; raw: string } | null>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("admin-tier-package");
    if (stored && packages.some((pkg) => pkg.slug === stored)) setSelected(stored);
  }, [packages]);

  useEffect(() => {
    if (selected) sessionStorage.setItem("admin-tier-package", selected);
  }, [selected]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch("/api/admin/package-tiers", { cache: "no-store" })
      .then(async (r) => {
        const data = (await r.json()) as {
          ok?: boolean;
          error?: string;
          tiersBySlug?: Record<string, { adult: Partial<Record<AdultTierCode, string>>; childFlatIdr: string; extras?: ExtraDraft[] }>;
          defaultTiers?: TierDraft | null;
        };
        if (!r.ok || data.ok === false) throw new Error(data.error || "Gagal memuat tier.");
        return data;
      })
      .then((data: {
        tiersBySlug?: Record<string, { adult: Partial<Record<AdultTierCode, string>>; childFlatIdr: string; extras?: ExtraDraft[] }>;
        defaultTiers?: TierDraft | null;
      }) => {
        if (cancelled) return;
        const storedDefault = data.defaultTiers ? toDraft(data.defaultTiers) : null;
        setDefaultTiers(storedDefault && draftHasPrice(storedDefault) ? storedDefault : null);
        const row = data.tiersBySlug?.[selected];
        if (!row) {
          const blank = emptyDraft();
          setDraft(blank);
          setBaseline(structuredClone(blank));
          setHiddenAdult([]);
          setHideChild(false);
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
        const hidden = hiddenFor(snapshot);
        setDraft(snapshot);
        setBaseline(structuredClone(snapshot));
        setHiddenAdult(hidden.adult);
        setHideChild(hidden.child);
        setEditing(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setMessage(err instanceof Error ? err.message : "Gagal memuat tier.");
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
    const current = visibleDraft();
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/package-tiers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        package_slug: selected,
        adult: current.adult,
        child_flat_idr: current.childFlatIdr,
        extras: current.extras,
      }),
    });
    setBusy(false);
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Gagal menyimpan tier.");
      return;
    }
    setMessage("Tier IDR tersimpan. Website mengonversi ke mata uang tamu otomatis.");
    setDraft(current);
    setBaseline(structuredClone(current));
    const hidden = hiddenFor(current);
    setHiddenAdult(hidden.adult);
    setHideChild(hidden.child);
    setEditing(false);
    setDiscountEdit(null);
    router.refresh();
  }

  function cancelEdit() {
    const restored = structuredClone(baseline);
    const hidden = hiddenFor(restored);
    setDraft(restored);
    setHiddenAdult(hidden.adult);
    setHideChild(hidden.child);
    setEditing(false);
    setDiscountEdit(null);
    setAddError(null);
    setNewLabel("");
    setNewMin("");
    setNewMax("");
    setNewPrice("");
    setMessage(null);
  }

  function visibleDraft(): TierDraft {
    const adult = { ...draft.adult };
    for (const code of hiddenAdult) adult[code] = "";
    return {
      adult,
      childFlatIdr: hideChild ? "" : draft.childFlatIdr,
      extras: draft.extras,
    };
  }

  function fillWithDefault() {
    if (!defaultTiers) {
      setMessage("Belum ada harga default. Isi tier ini, lalu simpan sebagai harga default.");
      return;
    }
    if (draftHasPrice(visibleDraft()) && !confirm("Ganti harga yang sedang diedit dengan harga default?")) return;
    const next = toDraft(defaultTiers);
    const hidden = hiddenFor(next);
    setDraft(next);
    setHiddenAdult(hidden.adult);
    setHideChild(hidden.child);
    setMessage("Harga default dimasukkan. Tekan Simpan tier kalau paket ini memakai harga itu.");
  }

  async function saveAsDefault() {
    const current = visibleDraft();
    if (!draftHasPrice(current)) {
      setMessage("Isi minimal satu harga sebelum menyimpan default.");
      return;
    }
    if (defaultTiers && !confirm("Ganti harga default yang sudah tersimpan dengan harga di layar ini?")) return;
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/package-tiers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        intent: "save-default",
        adult: current.adult,
        child_flat_idr: current.childFlatIdr,
        extras: current.extras,
      }),
    });
    setBusy(false);
    const data = (await res.json()) as { ok?: boolean; error?: string; defaultTiers?: TierDraft };
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Gagal menyimpan harga default.");
      return;
    }
    setDefaultTiers(structuredClone(current));
    setMessage("Harga ini sekarang jadi default. Paket lain bisa mengisinya dengan satu klik.");
  }

  function deleteAdult(code: AdultTierCode) {
    setDraft((prev) => ({ ...prev, adult: { ...prev.adult, [code]: "" } }));
    setHiddenAdult((prev) => (prev.includes(code) ? prev : [...prev, code]));
  }

  function deleteChild() {
    setDraft((prev) => ({ ...prev, childFlatIdr: "" }));
    setHideChild(true);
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
            Harga ini yang dipakai di kartu tur dan saat tamu memesan. Saat edit, ubah harga per orang
            atau persen diskonnya. Diskon dihitung dari harga 1 pax, dan mengubah diskon ikut mengubah harga.
          </p>
        </div>
        {!loading && !editing ? (
          <button
            type="button"
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-charcoal hover:border-charcoal/40"
            disabled={!selected}
            onClick={() => {
              setMessage(null);
              setDiscountEdit(null);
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
              {ADULT_TIER_CODES.filter((code) => !hiddenAdult.includes(code)).map((code) => (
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
                          onChange={(e) => {
                            const price = e.target.value.replace(/[^\d]/g, "");
                            if (discountEdit?.key === code) setDiscountEdit(null);
                            setDraft((prev) => ({
                              ...prev,
                              adult: { ...prev.adult, [code]: price },
                            }));
                          }}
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
                  <td className="py-2">
                    <div className="flex items-center gap-3">
                      {editing && code !== "solo" ? (
                        <input
                          className="input-admin w-24 font-mono text-sm"
                          inputMode="decimal"
                          placeholder={parseIdrAmount(draft.adult.solo) > 0 ? "0" : "Isi 1 pax"}
                          disabled={parseIdrAmount(draft.adult.solo) <= 0}
                          aria-label={`Diskon ${ADULT_TIER_LABELS[code]} persen`}
                          value={
                            discountEdit?.key === code
                              ? discountEdit.raw
                              : discountInputValue(draft.adult.solo, draft.adult[code])
                          }
                          onFocus={() =>
                            setDiscountEdit({
                              key: code,
                              raw: discountInputValue(draft.adult.solo, draft.adult[code]),
                            })
                          }
                          onBlur={() => setDiscountEdit(null)}
                          onChange={(e) => {
                            const raw = sanitizeDiscount(e.target.value);
                            setDiscountEdit({ key: code, raw });
                            const percent = parseDiscountInput(raw);
                            if (percent == null || parseIdrAmount(draft.adult.solo) <= 0) return;
                            const price = priceFromDiscount(draft.adult.solo, percent);
                            setDraft((prev) => ({
                              ...prev,
                              adult: { ...prev.adult, [code]: price },
                            }));
                          }}
                        />
                      ) : (
                        <span className="text-sm font-medium text-charcoal/70">
                          {discountLabel(draft.adult.solo, draft.adult[code], code === "solo")}
                        </span>
                      )}
                      {editing && code !== "solo" ? <span className="text-xs text-charcoal/45">%</span> : null}
                      {editing ? (
                        <button type="button" className="text-xs text-red-800 hover:underline" onClick={() => deleteAdult(code)}>
                          Hapus
                        </button>
                      ) : null}
                    </div>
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
                          onChange={(e) => {
                            const price = e.target.value.replace(/[^\d]/g, "");
                            if (discountEdit?.key === extra.code) setDiscountEdit(null);
                            setDraft((prev) => ({
                              ...prev,
                              extras: prev.extras.map((row) =>
                                row.code === extra.code ? { ...row, priceIdr: price } : row,
                              ),
                            }));
                          }}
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
                      {editing ? (
                        <input
                          className="input-admin w-24 font-mono text-sm"
                          inputMode="decimal"
                          placeholder={parseIdrAmount(draft.adult.solo) > 0 ? "0" : "Isi 1 pax"}
                          disabled={parseIdrAmount(draft.adult.solo) <= 0}
                          aria-label={`Diskon ${extra.label} persen`}
                          value={
                            discountEdit?.key === extra.code
                              ? discountEdit.raw
                              : discountInputValue(draft.adult.solo, extra.priceIdr)
                          }
                          onFocus={() =>
                            setDiscountEdit({
                              key: extra.code,
                              raw: discountInputValue(draft.adult.solo, extra.priceIdr),
                            })
                          }
                          onBlur={() => setDiscountEdit(null)}
                          onChange={(e) => {
                            const raw = sanitizeDiscount(e.target.value);
                            setDiscountEdit({ key: extra.code, raw });
                            const percent = parseDiscountInput(raw);
                            if (percent == null || parseIdrAmount(draft.adult.solo) <= 0) return;
                            const price = priceFromDiscount(draft.adult.solo, percent);
                            setDraft((prev) => ({
                              ...prev,
                              extras: prev.extras.map((row) =>
                                row.code === extra.code ? { ...row, priceIdr: price } : row,
                              ),
                            }));
                          }}
                        />
                      ) : (
                        <span className="text-sm font-medium text-charcoal/70">
                          {discountLabel(draft.adult.solo, extra.priceIdr, false)}
                        </span>
                      )}
                      {editing ? <span className="text-xs text-charcoal/45">%</span> : null}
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
              {hideChild ? null : (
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
                <td className="py-3">
                  {editing ? (
                    <button type="button" className="text-xs text-red-800 hover:underline" onClick={deleteChild}>
                      Hapus
                    </button>
                  ) : (
                    <span className="text-sm text-charcoal/40">—</span>
                  )}
                </td>
              </tr>
              )}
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
              className="rounded-md border border-stone-300 px-3 py-2 text-sm"
              disabled={busy}
              onClick={fillWithDefault}
            >
              Isi dengan harga default
            </button>
            <button
              type="button"
              className="rounded-md border border-stone-300 px-3 py-2 text-sm"
              disabled={busy}
              onClick={() => void saveAsDefault()}
            >
              Simpan sebagai harga default
            </button>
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