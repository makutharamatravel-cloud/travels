"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminToggle } from "@/components/admin/AdminToggle";

export function PricingEditor({
  vipEnabled,
  vipUpgradeUsd,
}: {
  vipEnabled: boolean;
  vipUpgradeUsd: string;
}) {
  const router = useRouter();
  const [vipOn, setVipOn] = useState(vipEnabled);
  const [vip, setVip] = useState(vipUpgradeUsd);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setVipOn(vipEnabled);
    setVip(vipUpgradeUsd);
  }, [vipEnabled, vipUpgradeUsd]);

  async function save() {
    setBusy(true);
    setMessage(null);
    const settings: Record<string, string> = {
      vip_upgrade_enabled: vipOn ? "true" : "false",
      vip_upgrade_usd: vip.trim() || "0",
    };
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
    setMessage("Penyesuaian harga tur tersimpan.");
    router.refresh();
  }

  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-4 rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold">Upgrade mobil VIP</h2>
        <p className="text-sm text-charcoal/55">
          Bagian ini mengatur opsi <strong>Upgrade to private VIP car</strong> di halaman pemesanan tur.
          Nyalakan kalau tamu boleh menambah mobil VIP pribadi. Matikan kalau yang tersedia hanya mobil shared.
        </p>
        <AdminToggle
          checked={vipOn}
          onChange={setVipOn}
          label="Upgrade VIP aktif"
          description="Nyala: tamu bisa memilih mobil VIP pribadi. Mati: opsi itu disembunyikan, yang tampil hanya mobil shared."
        />
        <label className="block text-sm">
          <span className="font-mono text-xs text-charcoal/60">vip_upgrade_usd</span>
          <span className="mt-1 block text-charcoal/80">
            Biaya upgrade mobil VIP — USD, sekali per pesanan (bukan per tamu). Dipakai saat switch di atas menyala.
          </span>
          <input
            className="input-admin mt-1 w-full"
            inputMode="decimal"
            value={vip}
            onChange={(e) => setVip(e.target.value)}
          />
        </label>
      </section>

      {message ? <p className="text-sm text-gold">{message}</p> : null}
      <button
        type="button"
        disabled={busy}
        onClick={() => void save()}
        className="rounded-md bg-charcoal px-4 py-2 text-sm text-white disabled:opacity-60"
      >
        {busy ? "Menyimpan…" : "Simpan penyesuaian"}
      </button>
    </div>
  );
}