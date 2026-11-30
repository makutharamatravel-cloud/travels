"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PaymentCardBrands } from "@/components/payment/PaymentCardBrands";
import { fill } from "@/lib/strings/fill-template";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        },
      ) => void;
    };
  }
}

export type PaymentCheckoutLabels = {
  eyebrow: string;
  title: string;
  orderLine: string;
  reserveNote: string;
  cardSectionTitle: string;
  cardSectionBody: string;
  idrNote: string;
  payWithCard: string;
  payWithCardDemo: string;
  loadingGateway: string;
  processing: string;
  gatewayNotReady: string;
  paymentFailed: string;
  windowClosed: string;
  poweredBy: string;
};

export function PaymentCheckout({
  orderId,
  totalLabel,
  idrTotalLabel,
  mode,
  snapToken: initialSnapToken,
  clientKey,
  isSandbox,
  labels,
}: {
  orderId: string;
  totalLabel: string;
  idrTotalLabel?: string;
  mode: "demo" | "midtrans";
  snapToken?: string;
  clientKey?: string;
  isSandbox: boolean;
  labels: PaymentCheckoutLabels;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [snapReady, setSnapReady] = useState(false);
  const [snapToken, setSnapToken] = useState(initialSnapToken);

  async function ensureSnapToken(): Promise<string | null> {
    if (snapToken) return snapToken;
    const res = await fetch("/api/payment/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const data = (await res.json()) as { ok: boolean; snapToken?: string; error?: string };
    if (!res.ok || !data.ok || !data.snapToken) {
      setError(data.error ?? labels.gatewayNotReady);
      return null;
    }
    setSnapToken(data.snapToken);
    return data.snapToken;
  }

  async function payDemo() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/payment/demo-complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    setLoading(false);
    if (!res.ok || !data.ok) {
      setError(data.error ?? labels.paymentFailed);
      return;
    }
    router.push(`/book/confirmation/${encodeURIComponent(orderId)}?paid=1`);
    router.refresh();
  }

  async function openSnap() {
    setError(null);
    setLoading(true);
    const token = await ensureSnapToken();
    setLoading(false);
    if (!token || !window.snap) {
      setError(labels.gatewayNotReady);
      return;
    }
    window.snap.pay(token, {
      onSuccess: () => {
        router.push(`/book/confirmation/${encodeURIComponent(orderId)}?paid=1`);
        router.refresh();
      },
      onPending: () => {
        router.push(`/book/confirmation/${encodeURIComponent(orderId)}?pending=1`);
        router.refresh();
      },
      onError: () => setError(labels.paymentFailed),
      onClose: () => setError(labels.windowClosed),
    });
  }

  const snapSrc = isSandbox
    ? "https://app.sandbox.midtrans.com/snap/snap.js"
    : "https://app.midtrans.com/snap/snap.js";

  return (
    <div className="paper-shadow overflow-hidden rounded-xl border border-stone-200 bg-white">
      <div className="border-b border-stone-200 bg-gradient-to-br from-parchment to-white px-6 py-5 sm:px-8">
        <p className="font-sans text-[11px] tracking-[0.35em] text-gold uppercase">{labels.eyebrow}</p>
        <h2 className="font-display mt-2 text-2xl text-charcoal sm:text-3xl">{labels.title}</h2>
        <p className="mt-2 font-sans text-sm text-charcoal/70">
          {fill(labels.orderLine, { orderId, total: totalLabel })}
        </p>
        {idrTotalLabel ? (
          <p className="mt-1 font-display text-lg text-charcoal tabular-nums">{idrTotalLabel}</p>
        ) : null}
        <p className="mt-1 font-sans text-[11px] text-charcoal/50">{labels.idrNote}</p>
      </div>

      <div className="px-6 py-6 sm:px-8">
        <p className="font-sans text-xs leading-relaxed text-charcoal/60">{labels.reserveNote}</p>

        <div className="mt-6 rounded-lg border border-stone-200/90 bg-parchment/40 p-4">
          <p className="font-sans text-sm font-semibold text-charcoal">{labels.cardSectionTitle}</p>
          <p className="mt-1 font-sans text-xs leading-relaxed text-charcoal/60">{labels.cardSectionBody}</p>
          <PaymentCardBrands />
        </div>

        {error ? (
          <p className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-900">
            {error}
          </p>
        ) : null}

        {mode === "demo" ? (
          <button
            type="button"
            disabled={loading}
            onClick={payDemo}
            className="laora-dest-cta mt-6 flex w-full items-center justify-center gap-2 bg-charcoal py-3.5 font-sans text-sm font-semibold tracking-[0.06em] text-parchment disabled:opacity-60"
          >
            {loading ? labels.processing : labels.payWithCardDemo}
          </button>
        ) : (
          <>
            {clientKey ? (
              <Script
                src={snapSrc}
                data-client-key={clientKey}
                strategy="afterInteractive"
                onLoad={() => setSnapReady(true)}
              />
            ) : null}
            <button
              type="button"
              disabled={!snapReady || loading}
              onClick={() => void openSnap()}
              className="laora-dest-cta mt-6 flex w-full items-center justify-center gap-2 bg-gold py-3.5 font-sans text-sm font-semibold tracking-[0.06em] text-charcoal disabled:!bg-stone-300 disabled:!text-stone-500"
            >
              {loading ? labels.processing : snapReady ? labels.payWithCard : labels.loadingGateway}
            </button>
          </>
        )}

        <p className="mt-4 text-center font-sans text-[10px] text-charcoal/45">
          {labels.poweredBy} Midtrans · {isSandbox ? "Sandbox" : "Production"}
        </p>
      </div>
    </div>
  );
}