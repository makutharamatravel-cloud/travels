"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Guide, Vehicle } from "@/lib/admin/resources";
import type { OrderLineRecord, OrderRecord } from "@/lib/booking/get-order";

const STATUSES = [
  "pending_payment",
  "proof_submitted",
  "paid",
  "confirmed",
  "assigned",
  "completed",
  "cancelled",
] as const;

type LineForm = { package_slug: string; tour_date: string; qty: number };

export function OrderEditor({
  order,
  lines,
  vehicles,
  guides,
}: {
  order: OrderRecord;
  lines: OrderLineRecord[];
  vehicles: Vehicle[];
  guides: Guide[];
}) {
  const router = useRouter();
  const [name, setName] = useState(order.name);
  const [email, setEmail] = useState(order.email);
  const [phone, setPhone] = useState(order.phone);
  const [pickup, setPickup] = useState(order.pickup);
  const [transport, setTransport] = useState(order.transport.toLowerCase());
  const [status, setStatus] = useState(order.status);
  const [vehicleId, setVehicleId] = useState(order.vehicleId);
  const [guideId, setGuideId] = useState(order.guideId);
  const [notes, setNotes] = useState(order.notes);
  const [lineState, setLineState] = useState<LineForm[]>(() =>
    lines.map((line) => ({
      package_slug: line.packageSlug,
      tour_date: line.tourDate,
      qty: Number.parseInt(line.qty, 10) || 1,
    })),
  );
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function updateLine(index: number, patch: Partial<LineForm>) {
    setLineState((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  async function save(nextStatus = status) {
    setSaving(true);
    setMessage(null);
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(order.orderId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        phone,
        pickup,
        transport,
        status: nextStatus,
        vehicle_id: vehicleId,
        guide_id: guideId,
        notes,
        lines: lineState,
      }),
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    setSaving(false);
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Could not save.");
      return;
    }
    setStatus(nextStatus);
    setMessage("Saved to Google Sheets.");
    router.refresh();
  }

  async function markSuccessful() {
    await save("confirmed");
  }

  async function removeOrder() {
  const ok = window.confirm(
      `Hapus permanen order ${order.orderId} dari Google Sheets?\n\nBaris di tab orders dan order_lines akan dihapus. Untuk batalkan booking tanpa hapus, pakai status "cancelled" saja.`,
    );
    if (!ok) return;
    setDeleting(true);
    setMessage(null);
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(order.orderId)}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    setDeleting(false);
    if (!res.ok || !data.ok) {
      setMessage(data.error ?? "Could not delete.");
      return;
    }
    router.push("/admin/orders");
    router.refresh();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="rounded border border-stone-200 bg-parchment p-6">
        <h2 className="font-sans text-sm font-semibold">Guest</h2>
        <div className="mt-4 space-y-3 font-sans text-sm">
          <Field label="Name" value={name} onChange={setName} />
          <Field label="Email" value={email} onChange={setEmail} type="email" />
          <Field label="Phone" value={phone} onChange={setPhone} />
          <Field label="Pickup" value={pickup} onChange={setPickup} />
          <label className="block">
            <span className="text-xs text-charcoal/55">Transport</span>
            <select
              className="input-admin mt-1 w-full"
              value={transport}
              onChange={(e) => setTransport(e.target.value)}
            >
              <option value="shared">Shared</option>
              <option value="vip">VIP</option>
            </select>
          </label>
          {order.paymentRef.startsWith("/payment-proofs/") ? (
            <div>
              <p className="text-xs text-charcoal/55">Bukti pembayaran</p>
              <a href={order.paymentRef} target="_blank" rel="noreferrer" className="mt-2 block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={order.paymentRef}
                  alt="Bukti pembayaran"
                  className="max-h-72 w-full rounded border border-stone-200 bg-white object-contain"
                />
              </a>
            </div>
          ) : (
            <p className="text-xs text-charcoal/45">
              Payment ref: <span className="font-mono">{order.paymentRef || "—"}</span>
            </p>
          )}
        </div>
        <h3 className="font-display mt-8 text-lg">Reschedule lines</h3>
        <p className="mt-1 font-sans text-xs text-charcoal/55">
          Change tour dates or guest counts. Capacity is re-checked before saving.
        </p>
        <ul className="mt-4 space-y-4">
          {lineState.map((line, index) => (
            <li key={`${line.package_slug}-${index}`} className="rounded border border-stone-200 bg-stone-50/80 p-3">
              <p className="font-sans text-[10px] font-semibold tracking-widest text-charcoal/50 uppercase">
                {line.package_slug}
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <label className="block font-sans text-xs">
                  <span className="label-xs">Tour date</span>
                  <input
                    type="date"
                    className="input-admin mt-1 w-full"
                    value={line.tour_date}
                    onChange={(e) => updateLine(index, { tour_date: e.target.value })}
                  />
                </label>
                <label className="block font-sans text-xs">
                  <span className="label-xs">Guests</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    className="input-admin mt-1 w-full"
                    value={line.qty}
                    onChange={(e) => updateLine(index, { qty: Number(e.target.value) || 1 })}
                  />
                </label>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded border border-stone-200 bg-parchment p-6">
        <h2 className="font-display text-xl">Operations</h2>
        <p className="mt-2 font-sans text-xs text-charcoal/55">
          Updates write to the <strong>orders</strong> and <strong>order_lines</strong> tabs.
        </p>
        {order.paymentRef.startsWith("/payment-proofs/") && status !== "confirmed" && status !== "paid" ? (
          <button
            type="button"
            onClick={markSuccessful}
            disabled={saving || deleting}
            className="mt-6 w-full rounded-md bg-gold py-2.5 font-sans text-sm font-medium text-charcoal disabled:opacity-60"
          >
            Tandai pesanan berhasil
          </button>
        ) : null}
        <label className="mt-6 block">
          <span className="label-xs">Status</span>
          <select
            className="input-admin mt-1 w-full"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-4 block">
          <span className="label-xs">Vehicle</span>
          <select
            className="input-admin mt-1 w-full"
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
          >
            <option value="">Unassigned</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.id} — {v.name} ({v.type}, cap {v.capacity})
              </option>
            ))}
          </select>
        </label>
        <label className="mt-4 block">
          <span className="label-xs">Guide</span>
          <select
            className="input-admin mt-1 w-full"
            value={guideId}
            onChange={(e) => setGuideId(e.target.value)}
          >
            <option value="">Unassigned</option>
            {guides.map((g) => (
              <option key={g.id} value={g.id}>
                {g.id} — {g.name}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-4 block">
          <span className="label-xs">Internal notes</span>
          <textarea
            className="input-admin mt-1 w-full resize-none"
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        {message ? <p className="mt-4 font-sans text-sm text-gold">{message}</p> : null}
        <button
          type="button"
          onClick={() => save()}
          disabled={saving || deleting}
          className="mt-6 w-full rounded-md bg-charcoal py-2.5 font-sans text-sm font-medium text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        <div className="mt-8 border-t border-stone-200 pt-6">
          <p className="text-xs text-charcoal/55">
            Batalkan booking: set status ke <strong>cancelled</strong> lalu simpan (tetap di Sheet untuk
            riwayat).
          </p>
          <button
            type="button"
            onClick={removeOrder}
            disabled={saving || deleting}
            className="mt-3 w-full rounded-md border border-red-200 bg-white py-2 font-sans text-sm text-red-800 hover:bg-red-50 disabled:opacity-60"
          >
            {deleting ? "Deleting…" : "Delete order permanently"}
          </button>
        </div>
      </section>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs text-charcoal/55">{label}</span>
      <input className="input-admin mt-1 w-full" type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
