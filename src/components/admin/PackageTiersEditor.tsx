"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ADULT_TIER_CODES, ADULT_TIER_LABELS } from "@/lib/pricing/tier-codes";
import type { AdultTierCode } from "@/lib/pricing/tier-codes";
import { formatIdrInput, parseIdrAmount } from "@/lib/pricing/parse-idr";

type SlugOption = { slug: string; title: string };

type TierDraft = {
  adult: Record<AdultTierCode, string>;
  childFlatIdr: string;
};

function emptyDraft(): TierDraft {
  return {
    adult: Object.fromEntries(ADULT_TIER_CODES.map((c) => [c, ""])) as Record<AdultTierCode, string>,
    childFlatIdr: "",
  };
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
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch("/api/admin/package-tiers")
      .then((r) => r.json())
      .then((data: { tiersBySlug?: Record<string, { adult: Partial<Record<AdultTierCode, string>>; childFlatIdr: string }> }) => {
        if (cancelled) return;
        const row = data.tiersBySlug?.[selected];
        if (!row) {
          setDraft(emptyDraft());
          return;
        }
        const adult = emptyDraft().adult;
        for (const code of ADULT_TIER_CODES) {
          adult[code] = row.adult?.[code] ?? "";
        }
        setDraft({ adult, childFlatIdr: row.childFlatIdr ?? "" });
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
      }),
    });
    setBusy(false);
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Gagal menyimpan tier.");
      return;
    }
    setMessage("Tier IDR tersimpan. Website mengonversi ke mata uang tamu otomatis.");
    router.refresh();
  }

  return (
    <section className="space-y-4 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold">Harga tier (IDR)</h2>
        <p className="mt-1 text-sm text-charcoal/55">
          Sama seperti spreadsheet operasional: harga dewasa per tier grup, harga anak flat per paket.
          Kolom <strong>price_display</strong> di Packages dipakai hanya jika tier kosong.
        </p>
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
                <th className="py-2 font-medium">IDR / orang</th>
              </tr>
            </thead>
            <tbody>
              {ADULT_TIER_CODES.map((code) => (
                <tr key={code} className="border-b border-stone-100">
                  <td className="py-2 pr-4 text-charcoal/80">{ADULT_TIER_LABELS[code]}</td>
                  <td className="py-2">
                    <input
                      className="input-admin w-full max-w-[200px] font-mono text-sm"
                      inputMode="numeric"
                      placeholder="1600000"
                      value={draft.adult[code]}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          adult: { ...prev.adult, [code]: e.target.value.replace(/[^\d.]/g, "") },
                        }))
                      }
                    />
                    {draft.adult[code] ? (
                      <span className="ml-2 text-xs text-charcoal/45">
                        Rp {formatIdrDisplay(draft.adult[code])}
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-3 pr-4 font-medium text-charcoal">Anak (flat semua tier)</td>
                <td className="py-3">
                  <input
                    className="input-admin w-full max-w-[200px] font-mono text-sm"
                    inputMode="numeric"
                    placeholder="300000"
                    value={draft.childFlatIdr}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        childFlatIdr: e.target.value.replace(/[^\d.]/g, ""),
                      }))
                    }
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn-admin-primary"
          disabled={busy || !selected}
          onClick={() => void save()}
        >
          {busy ? "Menyimpan…" : "Simpan tier"}
        </button>
        {message ? <p className="text-sm text-charcoal/70">{message}</p> : null}
      </div>
    </section>
  );
}