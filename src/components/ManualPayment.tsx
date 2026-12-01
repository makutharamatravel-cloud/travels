"use client";

import { useEffect, useId, useState } from "react";
import { fill } from "@/lib/strings/fill-template";

type Labels = {
  orderLine: string;
  reserveNote: string;
  accountName: string;
  paymentNumber: string;
  bankChannel: string;
  copy: string;
  copied: string;
  amount: string;
  orderCode: string;
  guestLine: string;
  stepTransfer: string;
  stepUpload: string;
  chooseFile: string;
  copyOrder: string;
  orderCopied: string;
  upload: string;
  uploadHint: string;
  send: string;
  sending: string;
  uploadError: string;
  sentTitle: string;
  sentBody: string;
  openWhatsapp: string;
  waiting: string;
  resend: string;
  missingNumber: string;
  askNumber: string;
  whatsappText: string;
};

export function ManualPayment({
  orderId,
  guestName,
  totalLabel,
  idrTotalLabel,
  bank,
  accountName,
  accountNumber,
  proofUrl,
  whatsappBase,
  labels,
}: {
  orderId: string;
  guestName: string;
  totalLabel: string;
  idrTotalLabel: string;
  bank: string;
  accountName: string;
  accountNumber: string;
  proofUrl: string;
  whatsappBase: string;
  labels: Labels;
}) {
  const uploadId = useId();
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [copiedOrder, setCopiedOrder] = useState(false);
  const [proof, setProof] = useState(proofUrl);
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  function whatsappHref(proofPath: string) {
    return `${whatsappBase}?text=${encodeURIComponent(
      fill(labels.whatsappText, {
        orderId,
        name: guestName,
        amount: idrTotalLabel,
        proof: `${origin}${proofPath}`,
      }),
    )}`;
  }

  async function copyText(value: string, which: "number" | "order") {
    try {
      await navigator.clipboard.writeText(value);
      if (which === "number") {
        setCopiedNumber(true);
        window.setTimeout(() => setCopiedNumber(false), 2000);
      } else {
        setCopiedOrder(true);
        window.setTimeout(() => setCopiedOrder(false), 2000);
      }
    } catch {
      /* clipboard blocked */
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return;
    setSending(true);
    setError(null);
    const body = new FormData();
    body.set("orderId", orderId);
    body.set("proof", file);
    const res = await fetch("/api/payment/proof", { method: "POST", body });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; proofUrl?: string; error?: string } | null;
    setSending(false);
    if (!res.ok || !data?.ok || !data.proofUrl) {
      setError(data?.error || labels.uploadError);
      return;
    }
    setProof(data.proofUrl);
    const href = `${whatsappBase}?text=${encodeURIComponent(
      fill(labels.whatsappText, {
        orderId,
        name: guestName,
        amount: idrTotalLabel,
        proof: `${window.location.origin}${data.proofUrl}`,
      }),
    )}`;
    window.open(href, "_blank", "noopener,noreferrer");
  }

  const labelKicker =
    "font-sans text-[10px] font-semibold tracking-[0.18em] text-charcoal/50 uppercase";

  return (
    <article className="laora-tour-book overflow-hidden shadow-[0_18px_50px_rgba(44,40,36,0.08)]">
      <header className="border-b border-stone-200/80 bg-white/70 px-5 py-5 sm:px-6 sm:py-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className={labelKicker}>{labels.orderCode}</p>
            <p className="mt-2 font-mono text-lg tracking-wide text-charcoal sm:text-xl">{orderId}</p>
            <p className="mt-2 font-sans text-sm text-charcoal/65">{fill(labels.guestLine, { name: guestName })}</p>
          </div>
          <button
            type="button"
            onClick={() => void copyText(orderId, "order")}
            className="shrink-0 rounded-lg border border-stone-300 bg-white px-3 py-2 font-sans text-[10px] font-semibold tracking-[0.14em] text-charcoal uppercase transition hover:border-gold/50 hover:bg-gold/5"
          >
            {copiedOrder ? labels.orderCopied : labels.copyOrder}
          </button>
        </div>
      </header>

      <div className="laora-tour-avail-result-grand mx-5 mt-5 rounded-xl sm:mx-6">
        <p className={labelKicker + " text-parchment/70"}>{labels.amount}</p>
        <p className="font-display mt-2 text-3xl leading-tight tabular-nums sm:text-4xl">{idrTotalLabel}</p>
        <p className="mt-1 font-sans text-sm text-parchment/80 tabular-nums">{totalLabel}</p>
      </div>

      <div className="mt-5 px-5 sm:px-6">
        <p className={labelKicker}>{labels.stepTransfer}</p>
        <p className="mt-2 font-sans text-sm leading-relaxed text-charcoal/70">{labels.reserveNote}</p>

        <dl className="mt-4 divide-y divide-stone-200/80 rounded-xl border border-stone-200/90 bg-white/80">
          {bank ? (
            <DetailRow label={labels.bankChannel} value={bank} />
          ) : null}
          {accountName ? <DetailRow label={labels.accountName} value={accountName} /> : null}
        </dl>

        {accountNumber ? (
          <div className="mt-4 rounded-xl border border-gold/35 bg-gradient-to-br from-gold/12 via-parchment/50 to-white p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className={labelKicker}>{labels.paymentNumber}</p>
                <p className="mt-2 break-all font-mono text-xl font-semibold tracking-wide text-charcoal sm:text-2xl">
                  {accountNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyText(accountNumber, "number")}
                className="laora-dest-cta laora-dest-cta--charcoal shrink-0 px-5 py-2.5 text-[10px]"
              >
                {copiedNumber ? labels.copied : labels.copy}
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/90 px-4 py-3 font-sans text-sm text-amber-950/90">
            {labels.missingNumber}
          </p>
        )}
      </div>

      <div className="mt-8 border-t border-stone-200/80 px-5 py-6 sm:px-6">
        {proof ? (
          <ProofSubmitted
            labels={labels}
            proof={proof}
            whatsappHref={whatsappHref(proof)}
          />
        ) : (
          <>
            <p className={labelKicker}>{labels.stepUpload}</p>
            <form onSubmit={submit} className="mt-4">
              <label
                htmlFor={uploadId}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-white/90 px-4 py-10 text-center transition hover:border-gold/45 hover:bg-gold/[0.04]"
              >
                <span className="font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal/45 uppercase">
                  {labels.upload}
                </span>
                <span className="mt-3 font-sans text-sm font-medium text-charcoal">
                  {file ? file.name : labels.chooseFile}
                </span>
                <span className="mt-2 font-sans text-xs text-charcoal/50">{labels.uploadHint}</span>
                <input
                  id={uploadId}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  className="sr-only"
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                />
              </label>

              {error ? (
                <p className="mt-4 rounded-lg border border-red-200/90 bg-red-50/90 px-4 py-3 font-sans text-sm text-red-900" role="alert">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={sending || !file}
                className="laora-dest-cta laora-dest-cta--charcoal mt-5 w-full py-3.5 disabled:!bg-stone-300 disabled:!text-stone-500"
              >
                {sending ? labels.sending : labels.send}
              </button>

              {!accountNumber ? (
                <a
                  href={whatsappBase}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 block text-center font-sans text-xs text-charcoal/60 underline decoration-gold/40 underline-offset-2 hover:text-charcoal"
                >
                  {labels.askNumber}
                </a>
              ) : null}
            </form>
          </>
        )}
      </div>
    </article>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-3.5 sm:px-5">
      <dt className="font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal/50 uppercase">{label}</dt>
      <dd className="text-right font-sans text-sm font-medium text-charcoal">{value}</dd>
    </div>
  );
}

function ProofSubmitted({
  labels,
  proof,
  whatsappHref,
}: {
  labels: Labels;
  proof: string;
  whatsappHref: string;
}) {
  return (
    <div className="rounded-xl border border-gold/30 bg-gold/5 px-4 py-5 sm:px-5">
      <h2 className="font-display text-2xl text-charcoal">{labels.sentTitle}</h2>
      <p className="mt-3 font-sans text-sm leading-relaxed text-charcoal/75">{labels.waiting}</p>
      <p className="mt-2 font-sans text-sm leading-relaxed text-charcoal/65">{labels.sentBody}</p>
      <a
        href={proof}
        target="_blank"
        rel="noreferrer"
        className="mt-5 block overflow-hidden rounded-lg border border-stone-200/90 bg-white shadow-sm"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={proof} alt={labels.upload} className="max-h-80 w-full object-contain" />
      </a>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noreferrer"
        className="laora-dest-cta laora-dest-cta--charcoal mt-5 inline-flex px-6 py-3"
      >
        {labels.resend}
      </a>
    </div>
  );
}