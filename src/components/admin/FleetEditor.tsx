"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Vehicle = { id: string; name: string; type: string; capacity: string; active: string };
type Guide = { id: string; name: string; phone: string; active: string };

export function FleetEditor({
  vehicles,
  guides,
}: {
  vehicles: Vehicle[];
  guides: Guide[];
}) {
  const router = useRouter();
  const [vDraft, setVDraft] = useState<Vehicle>({
    id: "",
    name: "",
    type: "car",
    capacity: "4",
    active: "true",
  });
  const [gDraft, setGDraft] = useState<Guide>({ id: "", name: "", phone: "", active: "true" });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function saveVehicle(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(vDraft),
    });
    setBusy(false);
    setMsg(res.ok ? "Vehicle tersimpan." : "Gagal.");
    if (res.ok) router.refresh();
  }

  async function saveGuide(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/guides", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(gDraft),
    });
    setBusy(false);
    setMsg(res.ok ? "Guide tersimpan." : "Gagal.");
    if (res.ok) router.refresh();
  }

  async function delVehicle(id: string) {
    if (!confirm(`Hapus vehicle ${id}?`)) return;
    await fetch(`/api/admin/vehicles?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    router.refresh();
  }

  async function delGuide(id: string) {
    if (!confirm(`Hapus guide ${id}?`)) return;
    await fetch(`/api/admin/guides?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold">Vehicles</h2>
        <table className="mt-3 w-full text-sm">
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id} className="border-b border-stone-50">
                <td className="py-2 font-mono text-xs">{v.id}</td>
                <td className="py-2">
                  {v.name} · {v.type} ({v.capacity})
                </td>
                <td className="py-2 text-right">
                  <button type="button" className="text-xs text-gold" onClick={() => setVDraft(v)}>
                    Edit
                  </button>
                  <button type="button" className="ml-2 text-xs text-red-700" onClick={() => delVehicle(v.id)}>
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <form onSubmit={saveVehicle} className="mt-4 grid gap-2 sm:grid-cols-2">
          {(
            [
              ["id", "ID"],
              ["name", "Name"],
              ["type", "Type"],
              ["capacity", "Capacity"],
              ["active", "active"],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="text-xs">
              {label}
              <input
                className="input-admin mt-1 w-full"
                value={vDraft[k]}
                onChange={(e) => setVDraft((p) => ({ ...p, [k]: e.target.value }))}
                required={k === "id" || k === "name"}
              />
            </label>
          ))}
          <button type="submit" disabled={busy} className="sm:col-span-2 rounded-md bg-charcoal py-2 text-sm text-white">
            Simpan vehicle
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-stone-200/90 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold">Guides</h2>
        <table className="mt-3 w-full text-sm">
          <tbody>
            {guides.map((g) => (
              <tr key={g.id} className="border-b border-stone-50">
                <td className="py-2 font-mono text-xs">{g.id}</td>
                <td className="py-2">
                  {g.name} {g.phone ? `· ${g.phone}` : ""}
                </td>
                <td className="py-2 text-right">
                  <button type="button" className="text-xs text-gold" onClick={() => setGDraft(g)}>
                    Edit
                  </button>
                  <button type="button" className="ml-2 text-xs text-red-700" onClick={() => delGuide(g.id)}>
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <form onSubmit={saveGuide} className="mt-4 grid gap-2">
          {(
            [
              ["id", "ID"],
              ["name", "Name"],
              ["phone", "Phone"],
              ["active", "active"],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="text-xs">
              {label}
              <input
                className="input-admin mt-1 w-full"
                value={gDraft[k]}
                onChange={(e) => setGDraft((p) => ({ ...p, [k]: e.target.value }))}
                required={k === "id" || k === "name"}
              />
            </label>
          ))}
          <button type="submit" disabled={busy} className="rounded-md bg-charcoal py-2 text-sm text-white">
            Simpan guide
          </button>
        </form>
      </section>
      {msg ? <p className="lg:col-span-2 text-sm text-gold">{msg}</p> : null}
    </div>
  );
}