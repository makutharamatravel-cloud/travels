"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Override = {
  date: string;
  packageSlug: string;
  transport: "vip" | "shared";
  capacity: number;
};

type PackageOption = { slug: string; name: string };

export function AvailabilityOverrides({
  packages,
  overrides,
}: {
  packages: PackageOption[];
  overrides: Override[];
}) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [packageSlug, setPackageSlug] = useState(packages[0]?.slug ?? "");
  const [transport, setTransport] = useState<"vip" | "shared">("shared");
  const [capacity, setCapacity] = useState("12");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function saveOverride(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        package_slug: packageSlug,
        transport,
        capacity: Number(capacity),
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setMessage(data.error ?? "Could not save.");
      return;
    }
    setMessage("Override saved.");
    router.refresh();
  }

  async function removeOverride(row: Override) {
    if (!confirm(`Remove override for ${row.date} (${row.packageSlug}, ${row.transport})?`)) return;
    setBusy(true);
    const params = new URLSearchParams({
      date: row.date,
      package_slug: row.packageSlug,
      transport: row.transport,
    });
    const res = await fetch(`/api/admin/availability?${params}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      setMessage("Could not delete.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-10 space-y-6">
      <h2 className="font-display text-xl">Date overrides</h2>
      <p className="max-w-2xl font-sans text-sm text-charcoal/70">
        Set how many slots a package has on one date. Shared = seats. VIP = cars. For a rental car, pick the “Sewa” row and VIP (1 slot = 1 car). Booked counts come from live orders, including ones waiting for payment.
      </p>

      <form
        onSubmit={saveOverride}
        className="grid gap-4 rounded border border-stone-200 bg-parchment p-5 sm:grid-cols-2 lg:grid-cols-5"
      >
        <label className="block font-sans text-xs">
          <span className="label-xs">Date</span>
          <input
            type="date"
            className="input-admin mt-1 w-full"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>
        <label className="block font-sans text-xs">
          <span className="label-xs">Package</span>
          <select
            className="input-admin mt-1 w-full"
            value={packageSlug}
            onChange={(e) => setPackageSlug(e.target.value)}
          >
            {packages.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block font-sans text-xs">
          <span className="label-xs">Transport</span>
          <select
            className="input-admin mt-1 w-full"
            value={transport}
            onChange={(e) => setTransport(e.target.value as "vip" | "shared")}
          >
            <option value="shared">Shared</option>
            <option value="vip">VIP</option>
          </select>
        </label>
        <label className="block font-sans text-xs">
          <span className="label-xs">Capacity</span>
          <input
            type="number"
            min={0}
            className="input-admin mt-1 w-full"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            required
          />
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-charcoal py-2.5 font-sans text-[10px] font-semibold tracking-[0.2em] text-parchment uppercase disabled:opacity-60"
          >
            Save override
          </button>
        </div>
      </form>

      {message ? <p className="font-sans text-sm text-gold">{message}</p> : null}

      {overrides.length > 0 ? (
        <table className="w-full overflow-hidden rounded border border-stone-200 bg-parchment font-sans text-sm">
          <thead>
            <tr className="border-b text-left text-[10px] uppercase tracking-widest text-charcoal/50">
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Package</th>
              <th className="px-3 py-2">Mode</th>
              <th className="px-3 py-2">Capacity</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {overrides.map((row) => (
              <tr key={`${row.date}-${row.packageSlug}-${row.transport}`} className="border-b border-stone-100">
                <td className="px-3 py-2">{row.date}</td>
                <td className="px-3 py-2">{row.packageSlug}</td>
                <td className="px-3 py-2 uppercase">{row.transport}</td>
                <td className="px-3 py-2">{row.capacity}</td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => removeOverride(row)}
                    className="font-sans text-[10px] uppercase tracking-widest text-red-800 hover:underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="font-sans text-sm text-charcoal/55">No overrides yet — defaults from settings apply.</p>
      )}
    </div>
  );
}