"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/messages/en";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import type { VisitorPackageQuotes } from "@/lib/currency/visitor-pricing-types";
import type { TourPackage } from "@/lib/sheets/packages";
import { earliestBookableIso, isBookableDate } from "@/lib/booking/lead-time";
import { AvailabilityHint } from "@/components/AvailabilityHint";
import { TourBookingCalendar, type TourCalendarLabels } from "@/components/tours/TourBookingCalendar";

type LineState = { packageSlug: string; tourDate: string; qty: number };

export function BookingForm({
  packages,
  initialPackageSlug,
  prefill,
  labels,
  priceQuotes,
}: {
  packages: TourPackage[];
  initialPackageSlug?: string;
  prefill?: { date?: string; guests?: number; transport?: "vip" | "shared" };
  labels: Dictionary["booking"];
  priceQuotes?: VisitorPackageQuotes;
}) {
  const router = useRouter();
  const defaultSlug = initialPackageSlug ?? packages[0]?.slug ?? "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pickup, setPickup] = useState("");
  const [transport, setTransport] = useState<"vip" | "shared">(prefill?.transport ?? "shared");
  const [notes, setNotes] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [lines, setLines] = useState<LineState[]>([
    {
      packageSlug: defaultSlug,
      tourDate: prefill?.date && isBookableDate(prefill.date) ? prefill.date : "",
      qty: prefill?.guests && prefill.guests > 0 ? prefill.guests : 2,
    },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lineCapacityOk, setLineCapacityOk] = useState<Record<number, boolean>>({});
  const idempotencyKey = useRef(crypto.randomUUID());

  const availabilityLabels = {
    slotsLeft: labels.slotsLeft,
    fullyBooked: labels.fullyBooked,
    notEnoughSeats: labels.notEnoughSeats,
    unitShared: labels.unitShared,
    unitVip: labels.unitVip,
  };

  const calendarLabels: TourCalendarLabels = {
    date: labels.tourDate,
    prevMonth: labels.calendarPrevMonth,
    nextMonth: labels.calendarNextMonth,
    legendAvailable: labels.calendarLegendAvailable,
    legendLimited: labels.calendarLegendLimited,
    legendFull: labels.calendarLegendFull,
    legendClosed: labels.calendarLegendClosed,
    noneOpen: labels.calendarNoneOpen,
    spotsLeft: labels.calendarSpotsLeft,
    usage: labels.calendarUsage,
    legendBooked: labels.calendarLegendBooked,
    slotsPerTimeLegend: labels.calendarSlotsPerTimeLegend,
    pickDateForSlots: labels.calendarPickDateForSlots,
    loading: labels.calendarLoading,
    error: labels.calendarError,
    retry: labels.calendarRetry,
  };

  const minTourDate = useMemo(() => earliestBookableIso(), []);

  const capacityBlocked = lines.some((line, index) => {
    if (!line.tourDate) return false;
    return lineCapacityOk[index] !== true;
  });

  const totalLabel = useMemo(() => {
    let sum = 0;
    for (const line of lines) {
      const unit = priceQuotes?.unitBySlug[line.packageSlug];
      if (unit != null && unit > 0) {
        sum += unit * line.qty;
        continue;
      }
      const pkg = packages.find((p) => p.slug === line.packageSlug);
      if (!pkg) continue;
      const match = pkg.price.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
      const fallbackUnit = match ? Number.parseFloat(match[1]) : 0;
      sum += fallbackUnit * line.qty;
    }
    if (sum <= 0) return "—";
    const currency = priceQuotes?.currency ?? "USD";
    return formatMoneyLocalized(sum, currency);
  }, [lines, packages, priceQuotes]);

  function updateLine(index: number, patch: Partial<LineState>) {
    setLines((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function addLine() {
    if (lines.length >= 3) return;
    setLines((prev) => [
      ...prev,
      { packageSlug: packages[0]?.slug ?? "", tourDate: "", qty: 2 },
    ]);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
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
          pickup,
          transport,
          startTime,
          notes,
          lines,
          idempotencyKey: idempotencyKey.current,
        }),
      });
      const data = (await res.json()) as { ok: boolean; order?: { orderId: string }; error?: string };
      if (!res.ok || !data.ok || !data.order) {
        setError(data.error ?? "Could not submit booking.");
        return;
      }
      router.push(`/book/pay/${encodeURIComponent(data.order.orderId)}`);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-1 w-full border border-stone-300 bg-white px-3 py-2 font-sans text-sm text-charcoal outline-none focus:border-gold";
  const labelClass =
    "font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal/60 uppercase";

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <div className="space-y-4">
        <h2 className="font-display text-2xl text-charcoal">{labels.yourJourneys}</h2>
        {lines.map((line, index) => (
          <CardChrome key={index}>
            {lines.length > 1 ? (
              <p className="mb-3 font-sans text-[10px] tracking-[0.2em] text-gold uppercase">
                {labels.packageIndex} {index + 1}
              </p>
            ) : null}
            <label className="block">
              <span className={labelClass}>{labels.package}</span>
              <select
                className={inputClass}
                value={line.packageSlug}
                onChange={(e) => updateLine(index, { packageSlug: e.target.value })}
                required
              >
                {packages.map((pkg) => (
                  <option key={pkg.slug} value={pkg.slug}>
                    {pkg.name} — {priceQuotes?.priceBySlug[pkg.slug] ?? pkg.price}
                  </option>
                ))}
              </select>
            </label>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <TourBookingCalendar
                  packageSlug={line.packageSlug}
                  transport={transport}
                  guestNeed={line.qty}
                  value={line.tourDate}
                  onChange={(iso) => updateLine(index, { tourDate: iso })}
                  minDate={minTourDate}
                  labels={calendarLabels}
                />
                <AvailabilityHint
                  date={line.tourDate}
                  packageSlug={line.packageSlug}
                  transport={transport}
                  qty={line.qty}
                  labels={availabilityLabels}
                  onStatus={(ok) =>
                    setLineCapacityOk((prev) => {
                      if (prev[index] === ok) return prev;
                      return { ...prev, [index]: ok };
                    })
                  }
                />
              </div>
              <label className="block">
                <span className={labelClass}>Pick-up time</span>
                <select className={inputClass} value={startTime} onChange={(e) => setStartTime(e.target.value)}>
                  {["08:00", "09:00", "13:00", "14:00"].map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className={labelClass}>{labels.guests}</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  className={inputClass}
                  value={line.qty}
                  onChange={(e) => updateLine(index, { qty: Number(e.target.value) })}
                  required
                />
              </label>
            </div>
          </CardChrome>
        ))}
        {lines.length < 3 ? (
          <button
            type="button"
            onClick={addLine}
            className="font-sans text-xs tracking-[0.15em] text-charcoal/60 uppercase hover:text-gold"
          >
            {labels.addPackageHint}
          </button>
        ) : null}
      </div>

      <div className="space-y-4">
        <h2 className="font-display text-2xl text-charcoal">{labels.guestDetails}</h2>
        <CardChrome>
          <label className="block">
            <span className={labelClass}>{labels.name}</span>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label className="mt-4 block">
            <span className={labelClass}>{labels.email}</span>
            <input
              type="email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="mt-4 block">
            <span className={labelClass}>{labels.phone}</span>
            <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </label>
          <label className="mt-4 block">
            <span className={labelClass}>{labels.pickup}</span>
            <input
              className={inputClass}
              placeholder={labels.pickupPlaceholder}
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              required
            />
          </label>
          <fieldset className="mt-4">
            <legend className={labelClass}>{labels.transport}</legend>
            <div className="mt-2 flex flex-wrap gap-4">
              {(
                [
                  ["shared", labels.shared],
                  ["vip", labels.vip],
                ] as const
              ).map(([value, text]) => (
                <label key={value} className="flex cursor-pointer items-center gap-2 font-sans text-sm">
                  <input
                    type="radio"
                    name="transport"
                    value={value}
                    checked={transport === value}
                    onChange={() => setTransport(value)}
                  />
                  {text}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="mt-4 block">
            <span className={labelClass}>{labels.notes}</span>
            <textarea
              className={`${inputClass} resize-none`}
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={labels.notesPlaceholder}
            />
          </label>
        </CardChrome>
      </div>

      {error ? (
        <p className="rounded border border-red-300/80 bg-red-50 px-4 py-3 font-sans text-sm text-red-900">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 pt-6">
        <div>
          <p className="font-sans text-[10px] tracking-[0.2em] text-charcoal/50 uppercase">{labels.total}</p>
          <p className="font-display text-3xl text-charcoal">{totalLabel}</p>
          <p className="mt-1 font-sans text-xs text-charcoal/55">{labels.paymentNote}</p>
        </div>
        <button
          type="submit"
          disabled={submitting || capacityBlocked}
          className="bg-charcoal px-8 py-3 font-sans text-[11px] font-semibold tracking-[0.2em] text-parchment uppercase disabled:opacity-60"
          title={capacityBlocked ? labels.fullyBooked : undefined}
        >
          {submitting ? labels.submitting : labels.submit}
        </button>
      </div>

      <p className="font-sans text-xs text-charcoal/55">
        {labels.legalPrefix}{" "}
        <Link href="/about" className="underline hover:text-charcoal">
          {labels.aboutLink}
        </Link>
        .
      </p>
    </form>
  );
}

function CardChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="paper-shadow border border-stone-200 bg-parchment p-6">{children}</div>
  );
}
