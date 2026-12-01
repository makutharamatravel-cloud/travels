"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/messages/en";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import { fill } from "@/lib/strings/fill-template";
import type { ParsedTourBookingQuery } from "@/lib/tours/booking-query";
import { PlacesAddressInput } from "@/components/maps/PlacesAddressInput";
import { PaymentCardBrands } from "@/components/payment/PaymentCardBrands";
import type { TourPackage } from "@/lib/sheets/packages";

type PaymentChoice = "pay_now" | "cash";

export function BookingDetailForm({
  pkg,
  query,
  formattedTourDate,
  displayPrice,
  unitPrice,
  currency,
  subtotalLabel,
  totalLabel,
  vipFeeLabel = null,
  capacityBlocked,
  capacityMessage,
  transportLabel,
  labels,
  bookingLabels,
  editHref,
  placesSearchEnabled,
}: {
  pkg: TourPackage;
  query: ParsedTourBookingQuery;
  formattedTourDate: string;
  displayPrice: string;
  unitPrice: number;
  currency: string;
  subtotalLabel: string;
  totalLabel: string;
  vipFeeLabel?: string | null;
  capacityBlocked: boolean;
  capacityMessage: string | null;
  transportLabel: string;
  labels: Dictionary["bookingDetailPage"];
  bookingLabels: Dictionary["booking"];
  editHref: string;
  placesSearchEnabled: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [pickup, setPickup] = useState("");
  const [pickupDetail, setPickupDetail] = useState("");
  const [dropoffSame, setDropoffSame] = useState(true);
  const [dropoff, setDropoff] = useState("");
  const [dropoffDetail, setDropoffDetail] = useState("");
  const [specialRequest, setSpecialRequest] = useState("");
  const [payment, setPayment] = useState<PaymentChoice>("pay_now");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKey = useRef(crypto.randomUUID());

  const zeroFee = useMemo(() => formatMoneyLocalized(0, currency), [currency]);

  const guestsLine = fill(labels.guestsComposition, {
    adults: query.adults,
    children: query.children,
  });

  const inputClass =
    "mt-1.5 w-full rounded-md border border-stone-300 bg-white px-3 py-2.5 font-sans text-sm text-charcoal outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30";
  const labelClass =
    "font-sans text-[10px] font-semibold tracking-[0.18em] text-charcoal/60 uppercase";

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (capacityBlocked) return;
    setError(null);
    setSubmitting(true);

    const phoneDigits = mobile.replace(/\D/g, "").replace(/^0+/, "");
    const phone = phoneDigits ? `+62${phoneDigits}` : "";
    const dropoffPoint = dropoffSame ? pickup.trim() : dropoff.trim();

    const noteParts: string[] = [];
    const pickupDetailTrimmed = pickupDetail.trim();
    if (pickupDetailTrimmed) {
      noteParts.push(`${labels.pickupDetailNoteLabel} ${pickupDetailTrimmed}`);
    }
    if (dropoffPoint && dropoffPoint !== pickup.trim()) {
      noteParts.push(`Drop-off: ${dropoffPoint}`);
      const dropoffDetailTrimmed = dropoffDetail.trim();
      if (dropoffDetailTrimmed) {
        noteParts.push(`${labels.dropoffDetailNoteLabel} ${dropoffDetailTrimmed}`);
      }
    }
    if (specialRequest.trim()) noteParts.push(specialRequest.trim());
    const paymentLabel = payment === "pay_now" ? labels.payNow : labels.payCash;
    noteParts.push(`Payment preference: ${paymentLabel}`);

    try {
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey.current,
        },
        body: JSON.stringify({
          name,
          email,
          phone,
          pickup: pickup.trim(),
          transport: query.transport,
          startTime: query.startTime,
          notes: noteParts.join("\n") || undefined,
          lines: [
            {
              packageSlug: query.packageSlug,
              tourDate: query.date,
              qty: query.guests,
              adults: query.adults,
              children: query.children,
            },
          ],
          idempotencyKey: idempotencyKey.current,
        }),
      });
      const data = (await res.json()) as { ok: boolean; order?: { orderId: string }; error?: string };
      if (!res.ok || !data.ok || !data.order) {
        setError(data.error ?? bookingLabels.fullyBooked);
        return;
      }
      const orderId = encodeURIComponent(data.order.orderId);
      if (payment === "pay_now") {
        router.push(`/book/pay/${orderId}`);
      } else {
        router.push(`/book/confirmation/${orderId}`);
      }
    } catch {
      setError(labels.submitError);
    } finally {
      setSubmitting(false);
    }
  }

  const hero = pkg.heroImageUrl;

  return (
    <form
      onSubmit={onSubmit}
      className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] lg:items-start lg:gap-10"
    >
      <div
        className="space-y-6 rounded-xl border border-stone-200/90 bg-white p-5 shadow-sm sm:p-7"
        aria-labelledby="booking-details-heading"
      >
        <h2 id="booking-details-heading" className="font-display text-xl text-charcoal sm:text-2xl">
          {labels.sectionBookingDetails}
        </h2>

        <label className="block">
          <span className={labelClass}>{bookingLabels.name}</span>
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={bookingLabels.name}
            autoComplete="name"
            required
          />
        </label>

        <label className="block">
          <span className={labelClass}>{bookingLabels.email}</span>
          <input
            type="email"
            className={inputClass}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={bookingLabels.email}
            autoComplete="email"
            required
          />
        </label>

        <div className="block">
          <span className={labelClass}>{labels.mobileLabel}</span>
          <div className="mt-1.5 flex overflow-hidden rounded-md border border-stone-300 bg-white focus-within:border-gold focus-within:ring-1 focus-within:ring-gold/30">
            <span className="flex items-center border-r border-stone-200 bg-stone-50 px-3 font-sans text-sm text-charcoal/70">
              {labels.phonePrefix}
            </span>
            <input
              type="tel"
              inputMode="numeric"
              className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 font-sans text-sm text-charcoal outline-none"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder={labels.mobilePlaceholder}
              autoComplete="tel-national"
              required
            />
          </div>
        </div>

        <fieldset className="space-y-2 border-t border-stone-200/80 pt-5">
          <legend className={labelClass}>{bookingLabels.pickup}</legend>
          <p className="font-sans text-xs text-charcoal/55">
            {labels.pickupAreaHint}{" "}
            <span className="text-gold">{labels.pickupAreaName}</span>
            {". "}
            <Link href="/contact" className="underline decoration-gold/40 underline-offset-2 hover:text-charcoal">
              {labels.changeArea}
            </Link>
          </p>
          <p className="font-sans text-sm text-charcoal/75">{labels.pickupPrompt}</p>
          <PlacesAddressInput
            searchEnabled={placesSearchEnabled}
            value={pickup}
            onChange={setPickup}
            placeholder={labels.pickupSearchPlaceholder}
            required
            inputClassName={inputClass}
            id="pickup-point"
            autocompleteHint={placesSearchEnabled ? labels.mapsSearchHint : labels.mapsSearchFallback}
          />
          <label className="mt-3 block">
            <span className={labelClass}>{labels.pickupDetailTitle}</span>
            <p className="mt-1 font-sans text-xs text-charcoal/55">{labels.pickupDetailHint}</p>
            <textarea
              className={`${inputClass} resize-none`}
              rows={3}
              value={pickupDetail}
              onChange={(e) => setPickupDetail(e.target.value)}
              placeholder={labels.pickupDetailPlaceholder}
              id="pickup-detail"
            />
          </label>
        </fieldset>

        <fieldset className="space-y-2 border-t border-stone-200/80 pt-5">
          <legend className={labelClass}>{labels.dropoffTitle}</legend>
          <p className="font-sans text-xs text-charcoal/55">
            {labels.pickupAreaHint}{" "}
            <span className="text-gold">{labels.pickupAreaName}</span>
            {". "}
            <Link href="/contact" className="underline decoration-gold/40 underline-offset-2 hover:text-charcoal">
              {labels.changeArea}
            </Link>
          </p>
          <label className="mt-2 flex cursor-pointer items-center gap-2 font-sans text-sm text-charcoal">
            <input
              type="checkbox"
              checked={dropoffSame}
              onChange={(e) => {
                setDropoffSame(e.target.checked);
                if (e.target.checked) {
                  setDropoff("");
                  setDropoffDetail("");
                }
              }}
              className="h-4 w-4 rounded border-stone-300 text-gold focus:ring-gold/40"
            />
            {labels.sameAsPickup}
          </label>
          {!dropoffSame ? (
            <>
              <PlacesAddressInput
                searchEnabled={placesSearchEnabled}
                value={dropoff}
                onChange={setDropoff}
                placeholder={labels.dropoffSearchPlaceholder}
                required
                inputClassName={inputClass}
                id="dropoff-point"
                autocompleteHint={placesSearchEnabled ? labels.mapsSearchHint : labels.mapsSearchFallback}
              />
              <label className="mt-3 block">
                <span className={labelClass}>{labels.dropoffDetailTitle}</span>
                <p className="mt-1 font-sans text-xs text-charcoal/55">{labels.dropoffDetailHint}</p>
                <textarea
                  className={`${inputClass} resize-none`}
                  rows={3}
                  value={dropoffDetail}
                  onChange={(e) => setDropoffDetail(e.target.value)}
                  placeholder={labels.dropoffDetailPlaceholder}
                  id="dropoff-detail"
                />
              </label>
            </>
          ) : null}
        </fieldset>

        <label className="block border-t border-stone-200/80 pt-5">
          <span className={labelClass}>{labels.specialRequestTitle}</span>
          <p className="mt-1 font-sans text-xs text-charcoal/55">{labels.specialRequestHint}</p>
          <textarea
            className={`${inputClass} resize-none`}
            rows={3}
            value={specialRequest}
            onChange={(e) => setSpecialRequest(e.target.value)}
            placeholder={labels.specialRequestPlaceholder}
          />
        </label>

        <fieldset className="border-t border-stone-200/80 pt-5">
          <legend className={`${labelClass} mb-3 block`}>{labels.paymentTitle}</legend>
          <div className="space-y-3">
            {(
              [
                ["pay_now", labels.payNow, null],
                ["cash", labels.payCash, labels.payCashHint],
              ] as const
            ).map(([value, title, hint]) => (
              <label
                key={value}
                className={`flex cursor-pointer gap-3 rounded-lg border px-4 py-3 transition ${
                  payment === value
                    ? "border-gold/60 bg-gold/5 shadow-sm"
                    : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={value}
                  checked={payment === value}
                  onChange={() => setPayment(value)}
                  className="mt-1 h-4 w-4 border-stone-300 text-gold focus:ring-gold/40"
                />
                <span className="min-w-0">
                  <span className="block font-sans text-sm font-semibold text-charcoal">{title}</span>
                  {value === "pay_now" ? (
                    <span className="mt-0.5 block font-sans text-xs leading-relaxed text-charcoal/55">
                      {labels.payNowHint}
                    </span>
                  ) : hint ? (
                    <span className="mt-0.5 block font-sans text-xs leading-relaxed text-charcoal/55">{hint}</span>
                  ) : null}
                  {value === "pay_now" && payment === "pay_now" ? (
                    <div className="mt-2">
                      <PaymentCardBrands compact />
                    </div>
                  ) : null}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {error ? (
          <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-900" role="alert">
            {error}
          </p>
        ) : null}

        {capacityMessage ? (
          <p className="font-sans text-xs text-amber-900" role="status">
            {capacityMessage}
          </p>
        ) : null}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-[calc(var(--site-header-offset,5.75rem)+0.75rem)]">
        <div className="overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-sm">
          <div className="relative aspect-[16/10] w-full bg-stone-200">
            {hero ? (
              <Image
                src={hero}
                alt=""
                fill
                className="object-cover"
                sizes="360px"
                unoptimized={hero.includes("drive.google.com")}
              />
            ) : null}
          </div>
          <div className="p-4">
            <p className="font-sans text-[10px] font-semibold tracking-[0.12em] text-charcoal/50 uppercase">
              {pkg.location}
            </p>
            <h3 className="font-display mt-1 text-base leading-snug text-charcoal">{pkg.name}</h3>
            <p className="mt-2 font-sans text-sm text-charcoal/80">
              {formattedTourDate}
              {query.startTime ? ` · ${query.startTime}` : ""}
            </p>
            <p className="mt-1 font-sans text-sm text-charcoal/65">{guestsLine}</p>
            <span className="mt-3 inline-block rounded-md border border-stone-200 bg-parchment/80 px-2 py-0.5 font-sans text-[10px] tracking-wide text-charcoal/75">
              {transportLabel}
            </span>
            <Link
              href={editHref}
              className="mt-3 block font-sans text-xs text-gold underline decoration-gold/50 underline-offset-2 hover:text-charcoal"
            >
              {labels.edit}
            </Link>
          </div>
        </div>

        <div className="laora-tour-book overflow-hidden">
          <div className="border-b border-stone-200/80 px-4 py-3">
            <p className="font-sans text-sm font-semibold text-charcoal">{labels.priceDetailsHeading}</p>
          </div>
          <dl className="space-y-2 px-4 py-3 font-sans text-sm text-charcoal/80">
            <div className="flex justify-between gap-2">
              <dt>{labels.lineSubtotal}</dt>
              <dd className="font-medium tabular-nums text-charcoal">{subtotalLabel}</dd>
            </div>
            {vipFeeLabel ? (
              <div className="flex justify-between gap-2">
                <dt>VIP</dt>
                <dd className="font-medium tabular-nums text-charcoal">+{vipFeeLabel}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-2 text-charcoal/60">
              <dt>{labels.linePickupFee}</dt>
              <dd className="tabular-nums">{zeroFee}</dd>
            </div>
            <div className="flex justify-between gap-2 text-charcoal/60">
              <dt>{labels.lineDropoffFee}</dt>
              <dd className="tabular-nums">{zeroFee}</dd>
            </div>
            <div className="flex justify-between gap-2 text-charcoal/60">
              <dt>{labels.lineGuideLanguage}</dt>
              <dd className="tabular-nums">{zeroFee}</dd>
            </div>
          </dl>
          <div className="laora-tour-avail-result-grand mx-3 mb-3 rounded-lg !bg-charcoal px-4 py-3">
            <p className="font-sans text-[10px] tracking-[0.14em] text-parchment/70 uppercase">{labels.totalAfterTax}</p>
            <p className="font-display mt-0.5 text-2xl tabular-nums">{totalLabel}</p>
            <p className="mt-1 font-sans text-[10px] leading-snug text-parchment/65">* {labels.currencyNote}</p>
          </div>
          <div className="border-t border-stone-200/80 px-4 py-4">
            <button
              type="submit"
              disabled={submitting || capacityBlocked || !query.startTime}
              className="laora-dest-cta w-full bg-gold py-3.5 text-center font-sans text-sm font-semibold tracking-[0.06em] text-charcoal !shadow-md hover:!brightness-105 disabled:!bg-stone-300 disabled:!text-stone-500"
            >
              {submitting ? bookingLabels.submitting : labels.bookNow}
            </button>
          </div>
        </div>
      </aside>
    </form>
  );
}