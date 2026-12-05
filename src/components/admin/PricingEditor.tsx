"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminToggle } from "@/components/admin/AdminToggle";
import {
  CAR_RENTAL_PUBLIC_KEY,
  carDescEnKey,
  carDescIdKey,
  carImageKey,
} from "@/lib/pricing/car-settings-keys";

type CarRow = {
  slug: string;
  name: string;
  usdPerDay: number;
  fallbackImage: string;
  image: string;
  descEn: string;
  descId: string;
};

export function PricingEditor({
  vipUpgradeUsd,
  childPricePercent,
  carRentalPublic,
  cars,
}: {
  vipUpgradeUsd: string;
  childPricePercent: string;
  carRentalPublic: boolean;
  cars: CarRow[];
}) {
  const router = useRouter();
  const [vip, setVip] = useState(vipUpgradeUsd);
  const [child, setChild] = useState(childPricePercent);
  const [rates, setRates] = useState<Record<string, string>>(() =>
    Object.fromEntries(cars.map((car) => [car.slug, String(car.usdPerDay)])),
  );
  const [images, setImages] = useState<Record<string, string>>(() =>
    Object.fromEntries(cars.map((car) => [car.slug, car.image])),
  );
  const [descEn, setDescEn] = useState<Record<string, string>>(() =>
    Object.fromEntries(cars.map((car) => [car.slug, car.descEn])),
  );
  const [descId, setDescId] = useState<Record<string, string>>(() =>
    Object.fromEntries(cars.map((car) => [car.slug, car.descId])),
  );
  const [rentalPublic, setRentalPublic] = useState(carRentalPublic);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadingSlug, setUploadingSlug] = useState<string | null>(null);

  async function uploadCarImage(slug: string, file: File) {
    setUploadingSlug(slug);
    setMessage(null);
    const form = new FormData();
    form.set("slug", slug);
    form.set("file", file);
    const res = await fetch("/api/admin/car-rental/image", { method: "POST", body: form });
    setUploadingSlug(null);
    const data = (await res.json()) as { ok?: boolean; image_url?: string; error?: string };
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Upload gambar gagal.");
      return;
    }
    if (data.image_url) {
      setImages((prev) => ({ ...prev, [slug]: data.image_url! }));
    }
    setMessage(`Foto ${slug} di-upload.`);
    router.refresh();
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    const settings: Record<string, string> = {
      vip_upgrade_usd: vip.trim() || "0",
      child_price_percent: child.trim() || "100",
      [CAR_RENTAL_PUBLIC_KEY]: rentalPublic ? "true" : "false",
    };
    for (const car of cars) {
      settings[`car_${car.slug}_usd`] = (rates[car.slug] ?? "").trim() || "0";
      const imageValue = (images[car.slug] ?? "").trim();
      settings[carImageKey(car.slug)] = imageValue;
      settings[carDescEnKey(car.slug)] = (descEn[car.slug] ?? "").trim();
      settings[carDescIdKey(car.slug)] = (descId[car.slug] ?? "").trim();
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
    setMessage("Harga, gambar, dan deskripsi tersimpan. Cek halaman /car-rental.");
    router.refresh();
  }

  return (
    <div className="max-w-3xl space-y-8">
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
          <span className="mt-1 block text-charcoal/80">
            Harga anak — persen dari harga dewasa jika <strong>tier IDR</strong> belum diisi; abaikan bila tier anak sudah ada di
            atas.
          </span>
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
        <p className="text-sm text-charcoal/55">
          Tarif harian (USD, termasuk sopir), foto kendaraan, dan deskripsi singkat di kartu <code>/car-rental</code>.
          Upload mengganti file di <code>public/car-rental/</code>, atau isi URL penuh (https://…).
        </p>
        <AdminToggle
          checked={rentalPublic}
          onChange={setRentalPublic}
          label="Tampilkan halaman sewa mobil"
          description="Mati: pengunjung melihat “coming soon” di /car-rental (harga & armada tetap tersimpan). Hidup: daftar mobil dan checkout seperti biasa."
        />
        <ul className="space-y-6">
          {cars.map((car) => {
            const preview = images[car.slug] || car.fallbackImage;
            return (
              <li key={car.slug} className="rounded-lg border border-stone-100 bg-stone-50/60 p-4">
                <p className="font-display text-lg text-charcoal">{car.name}</p>
                <p className="font-mono text-[10px] text-charcoal/45">{car.slug}</p>

                <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="relative h-28 w-44 shrink-0 overflow-hidden rounded-md border border-stone-200 bg-white">
                    {preview ? (
                      <Image
                        src={preview}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="176px"
                        unoptimized={preview.startsWith("http")}
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-xs text-charcoal/40">No image</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-3">
                    <label className="block text-sm">
                      <span className="font-mono text-xs text-charcoal/60">{carImageKey(car.slug)}</span>
                      <input
                        className="input-admin mt-1 w-full"
                        placeholder={car.fallbackImage}
                        value={images[car.slug] ?? ""}
                        onChange={(e) => setImages((prev) => ({ ...prev, [car.slug]: e.target.value }))}
                      />
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-stone-300 bg-white px-3 py-2 text-xs font-medium hover:bg-stone-50">
                      {uploadingSlug === car.slug ? "Mengupload…" : "Upload foto"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={uploadingSlug !== null}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void uploadCarImage(car.slug, f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>

                <label className="mt-4 block text-sm">
                  <span className="font-mono text-xs text-charcoal/60">car_{car.slug}_usd</span>
                  <span className="mt-1 block text-charcoal/80">Tarif per hari (USD)</span>
                  <input
                    className="input-admin mt-1 w-full max-w-xs"
                    inputMode="decimal"
                    value={rates[car.slug] ?? ""}
                    onChange={(e) => setRates((prev) => ({ ...prev, [car.slug]: e.target.value }))}
                  />
                </label>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="font-mono text-xs text-charcoal/60">{carDescEnKey(car.slug)}</span>
                    <span className="mt-1 block text-charcoal/70">Deskripsi (English)</span>
                    <textarea
                      className="input-admin mt-1 min-h-[4.5rem] w-full resize-y"
                      rows={3}
                      value={descEn[car.slug] ?? ""}
                      onChange={(e) => setDescEn((prev) => ({ ...prev, [car.slug]: e.target.value }))}
                      placeholder="Comfortable MPV for family trips around Jakarta…"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="font-mono text-xs text-charcoal/60">{carDescIdKey(car.slug)}</span>
                    <span className="mt-1 block text-charcoal/70">Deskripsi (Bahasa Indonesia)</span>
                    <textarea
                      className="input-admin mt-1 min-h-[4.5rem] w-full resize-y"
                      rows={3}
                      value={descId[car.slug] ?? ""}
                      onChange={(e) => setDescId((prev) => ({ ...prev, [car.slug]: e.target.value }))}
                      placeholder="MPV nyaman untuk keluarga di Jakarta…"
                    />
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {message ? <p className="text-sm text-gold">{message}</p> : null}
      <button
        type="button"
        disabled={busy || uploadingSlug !== null}
        onClick={() => void save()}
        className="rounded-md bg-charcoal px-4 py-2 text-sm text-white disabled:opacity-60"
      >
        {busy ? "Menyimpan…" : "Simpan semua"}
      </button>
    </div>
  );
}