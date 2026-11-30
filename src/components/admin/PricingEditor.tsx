"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type CarRate = { slug: string; name: string; usdPerDay: number };

export function PricingEditor({
  vipUpgradeUsd,
  childPricePercent,
  cars,
}: {
  vipUpgradeUsd: string;
  childPricePercent: string;
  cars: CarRate[];
}) {
  const router = useRouter();
  const [vip, setVip] = useState(vipUpgradeUsd);
  const [child, setChild] = useState(childPricePercent);
  const [rates, setRates] = useState<Record<string, string>>(() =>
    Object.fromEntries(cars.map((car) => [car.slug, String(car.usdPerDay)])),
  );
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setMessage(null);
    const settings: Record<string, string> = {
      vip_upgrade_usd: vip.trim() || "0",
      child_price_percent: child.trim() || "100",
    };
    for (const car of cars) {
      settings[`car_${car.slug}_usd`] = (rates[car.slug] ?? "").trim() || "0";
    }
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings }),
    });
    setBusy(false);
    if (!res.ok) {
      setMessage("Gagal menyimpan.");
      return;
    }
    setMessage("Harga tersimpan. Halaman tur dan sewa mobil memakai angka ini.");
    router.refresh();
  }

  return (
    <div className="max-w-xl space-y-8">
      <section className="space-y-4 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold">Tur</h2>
        <p className="text-sm text-charcoal/55">
          Harga dasar per tamu tetap di <strong>Packages</strong> (harga jual). Di sini yang diatur adalah
          penyesuaian.
        </p>
        <label className="block text-sm">
          <span className="font-mono text-xs text-charcoal/60">vip_upgrade_usd</span>
          <span className="mt-1 block text-charcoal/80">Upgrade VIP — USD, sekali per pesanan (bukan per tamu)</span>
          <input
            className="input-admin mt-1 w-full"
            inputMode="decimal"
            value={vip}
            onChange={(e) => setVip(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="font-mono text-xs text-charcoal/60">child_price_percent</span>
          <span className="mt-1 block text-charcoal/80">Harga anak — persen dari harga dewasa (100 = sama)</span>
          <input
            className="input-admin mt-1 w-full"
            inputMode="decimal"
            value={child}
            onChange={(e) => setChild(e.target.value)}
          />
        </label>
      </section>

      <section className="space-y-4 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold">Sewa mobil</h2>
        <p className="text-sm text-charcoal/55">Tarif harian dalam USD, sudah termasuk sopir. Kurs mengikuti mata uang pengunjung.</p>
        <ul className="space-y-3">
          {cars.map((car) => (
            <li key={car.slug}>
              <label className="block text-sm">
                <span className="font-mono text-xs text-charcoal/60">car_{car.slug}_usd</span>
                <span className="mt-1 block text-charcoal/80">{car.name}</span>
                <input
                  className="input-admin mt-1 w-full"
                  inputMode="decimal"
                  value={rates[car.slug] ?? ""}
                  onChange={(e) => setRates((prev) => ({ ...prev, [car.slug]: e.target.value }))}
                />
              </label>
            </li>
          ))}
        </ul>
      </section>

      {message ? <p className="text-sm text-gold">{message}</p> : null}
      <button
        type="button"
        disabled={busy}
        onClick={() => void save()}
        className="rounded-md bg-charcoal px-4 py-2 text-sm text-white disabled:opacity-60"
      >
        {busy ? "Menyimpan…" : "Simpan harga"}
      </button>
    </div>
  );
}
