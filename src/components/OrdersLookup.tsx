"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import type { GuestOrderView } from "@/lib/booking/guest-orders";

export type OrdersLabels = {
  email: string;
  phone: string;
  orderCode: string;
  orderCodePlaceholder: string;
  lookupHint: string;
  lookup: string;
  looking: string;
  none: string;
  foundHeading: string;
  pay: string;
  view: string;
  error: string;
  needIdentifier: string;
  dividerOr: string;
  statusPending: string;
  statusProof: string;
  statusPaid: string;
  statusConfirmed: string;
  statusAssigned: string;
  statusCompleted: string;
  statusCancelled: string;
};

const OPEN = new Set(["pending_payment", "proof_submitted"]);

export function OrdersLookup({
  labels,
  currency,
  perUsd,
}: {
  labels: OrdersLabels;
  currency: string;
  perUsd: number;
}) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [orderId, setOrderId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GuestOrderView[] | null>(null);

  const totals = useMemo(() => {
    if (!result) return {};
    return Object.fromEntries(
      result.map((order) => [
        order.orderId,
        formatMoneyLocalized(Math.round(Number.parseFloat(order.totalUsd) * perUsd), currency) ||
          order.totalUsd,
      ]),
    );
  }, [result, currency, perUsd]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);

    const code = orderId.trim();
    const hasContact = email.trim().includes("@") && phone.replace(/\D/g, "").length >= 8;
    if (!code && !hasContact) {
      setBusy(false);
      setError(labels.needIdentifier);
      return;
    }

    const res = await fetch("/api/orders/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        code ? { orderId: code } : { email: email.trim(), phone: phone.trim() },
      ),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; orders?: GuestOrderView[] } | null;
    setBusy(false);
    if (!res.ok || !data?.ok || !data.orders) {
      setError(labels.error);
      return;
    }
    setResult(data.orders);
  }

  const labelClass =
    "font-sans text-[10px] font-semibold tracking-[0.18em] text-charcoal/55 uppercase";
  const inputClass =
    "mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 font-sans text-sm text-charcoal outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30";

  return (
    <div className="mt-10">
      <article className="laora-tour-book overflow-hidden shadow-[0_18px_50px_rgba(44,40,36,0.08)]">
        <div className="border-b border-stone-200/80 bg-white/70 px-5 py-5 sm:px-6">
          <p className="font-sans text-sm leading-relaxed text-charcoal/70">{labels.lookupHint}</p>
        </div>

        <form onSubmit={submit} className="space-y-6 px-5 py-6 sm:px-6">
          <label className="block">
            <span className={labelClass}>{labels.orderCode}</span>
            <input
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={orderId}
              onChange={(event) => setOrderId(event.target.value)}
              placeholder={labels.orderCodePlaceholder}
              className={`${inputClass} font-mono tracking-wide`}
            />
          </label>

          <p className="text-center font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal/40 uppercase">
            {labels.dividerOr}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={labelClass}>{labels.email}</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className={labelClass}>{labels.phone}</span>
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          {error ? (
            <p className="rounded-lg border border-red-200/90 bg-red-50/90 px-4 py-3 font-sans text-sm text-red-900" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="laora-dest-cta laora-dest-cta--charcoal w-full py-3.5 disabled:!bg-stone-300 disabled:!text-stone-500"
          >
            {busy ? labels.looking : labels.lookup}
          </button>
        </form>
      </article>

      {result ? (
        <div className="mt-8">
          <h2 className="font-display text-2xl text-charcoal">{labels.foundHeading}</h2>
          {result.length === 0 ? (
            <p className="mt-3 font-sans text-sm text-charcoal/70">{labels.none}</p>
          ) : (
            <OrderCards orders={result} labels={labels} totals={totals} className="mt-4" />
          )}
        </div>
      ) : null}
    </div>
  );
}

export function OrderCards({
  orders,
  labels,
  totals,
  className,
}: {
  orders: GuestOrderView[];
  labels: Pick<
    OrdersLabels,
    "pay" | "view" | "statusPending" | "statusProof" | "statusPaid" | "statusConfirmed" | "statusAssigned" | "statusCompleted" | "statusCancelled"
  >;
  totals?: Record<string, string>;
  className?: string;
}) {
  return (
    <ul className={`space-y-4 ${className ?? ""}`}>
      {orders.map((order) => {
        const open = OPEN.has(order.status.toLowerCase());
        const status = statusText(order.status, labels);
        const summary =
          order.lines.map((line) => `${line.title} · ${line.tourDate}`).join(" · ") || order.pickup;
        const total = totals?.[order.orderId] || order.totalUsd;

        return (
          <li
            key={order.orderId}
            className="laora-tour-book overflow-hidden shadow-[0_8px_28px_rgba(44,40,36,0.06)]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200/80 bg-white/60 px-5 py-4">
              <p className="font-mono text-sm tracking-wide text-charcoal">{order.orderId}</p>
              <span className="rounded-full border border-gold/35 bg-gold/10 px-2.5 py-1 font-sans text-[9px] font-semibold tracking-[0.14em] text-charcoal uppercase">
                {status}
              </span>
            </div>
            <div className="px-5 py-4">
              <p className="font-sans text-sm leading-relaxed text-charcoal/80">{summary}</p>
              <p className="mt-2 font-display text-xl tabular-nums text-charcoal">{total}</p>
              <Link
                href={
                  open
                    ? `/book/pay/${encodeURIComponent(order.orderId)}`
                    : `/book/confirmation/${encodeURIComponent(order.orderId)}`
                }
                className="laora-dest-cta laora-dest-cta--outline mt-4 inline-flex px-5 py-2.5 text-[10px]"
              >
                {open ? labels.pay : labels.view}
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function statusText(
  status: string,
  labels: Pick<
    OrdersLabels,
    "statusPending" | "statusProof" | "statusPaid" | "statusConfirmed" | "statusAssigned" | "statusCompleted" | "statusCancelled"
  >,
) {
  switch (status.toLowerCase()) {
    case "pending_payment":
      return labels.statusPending;
    case "proof_submitted":
      return labels.statusProof;
    case "paid":
      return labels.statusPaid;
    case "confirmed":
      return labels.statusConfirmed;
    case "assigned":
      return labels.statusAssigned;
    case "completed":
      return labels.statusCompleted;
    case "cancelled":
      return labels.statusCancelled;
    default:
      return status.replace(/_/g, " ");
  }
}