"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { earliestBookableIso } from "@/lib/booking/lead-time";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import { PlacesAddressInput } from "@/components/maps/PlacesAddressInput";
import {
  rentalDayCount,
  RENTAL_CITIES,
  type RentalCity,
} from "@/lib/car-rental/catalog";

export type CarRentalCard = {
  slug: string;
  name: string;
  typeLabel: string;
  seats: number;
  bags: number;
  usdPerDay: number;
  image: string;
  description?: string;
};

type Labels = {
  cityLabel: string;
  startLabel: string;
  endLabel: string;
  search: string;
  perDay: string;
  seats: string;
  bags: string;
  withDriver: string;
  select: string;
  selected: string;
  days: string;
  total: string;
  taxesNote: string;
  pickup: string;
  pickupPlaceholder: string;
  mapsSearchHint: string;
  mapsSearchFallback: string;
  pickupDetailTitle: string;
  pickupDetailHint: string;
  pickupDetailPlaceholder: string;
  pickupDetailNoteLabel: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  notesPlaceholder: string;
  pay: string;
  submitting: string;
  change: string;
  cities: Record<RentalCity, string>;
};

function fill(template: string, vars: Record<string, string | number>) {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    template,
  );
}

export function CarRentalBrowser({
  vehicles,
  labels,
  currency,
  perUsd,
  placesSearchEnabled,
}: {
  vehicles: CarRentalCard[];
  labels: Labels;
  currency: string;
  perUsd: number;
  placesSearchEnabled: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const minDate = useMemo(() => earliestBookableIso(), []);
  const [city, setCity] = useState<RentalCity>("tangerang");
  const [startDate, setStartDate] = useState(minDate);
  const [endDate, setEndDate] = useState(minDate);
  const [picked, setPicked] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pickup, setPickup] = useState("");
  const [pickupDetail, setPickupDetail] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKey = useRef(crypto.randomUUID());

  const days = rentalDayCount(startDate, endDate);
  const vehicle = vehicles.find((v) => v.slug === picked) ?? null;
  const totalLabel =
    vehicle && days
      ? formatMoneyLocalized(Math.round(vehicle.usdPerDay * days * perUsd), currency)
      : "—";

  function money(usd: number) {
    return formatMoneyLocalized(Math.round(usd * perUsd), currency);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!vehicle || !days) {
      setError(labels.search);
      return;
    }
    setError(null);
    setSubmitting(true);
    const noteParts: string[] = [];
    const pickupDetailTrimmed = pickupDetail.trim();
    if (pickupDetailTrimmed) {
      noteParts.push(`${labels.pickupDetailNoteLabel} ${pickupDetailTrimmed}`);
    }
    if (notes.trim()) noteParts.push(notes.trim());
    try {
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey.current,
        },
        body: JSON.stringify({
          product: "car_rental",
          vehicleSlug: vehicle.slug,
          city,
          startDate,
          endDate,
          name,
          email,
          phone,
          pickup: pickup.trim(),
          notes: noteParts.length > 0 ? noteParts.join("\n") : undefined,
          idempotencyKey: idempotencyKey.current,
        }),
      });
      const data = (await res.json()) as { ok: boolean; order?: { orderId: string }; error?: string };
      if (!res.ok || !data.ok || !data.order) {
        setError(data.error ?? "Could not reserve this car.");
        idempotencyKey.current = crypto.randomUUID();
        return;
      }
      router.push(`/book/pay/${encodeURIComponent(data.order.orderId)}`);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const field =
    "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-sans text-sm text-charcoal outline-none focus:border-gold";
  const labelClass =
    "font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal/55 uppercase";

  return (
    <div className="mt-10">
      <form
        className="laora-tour-book grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_auto] lg:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setPicked(null);
        }}
      >
        <label>
          <span className={labelClass}>{labels.cityLabel}</span>
          <select className={field} value={city} onChange={(e) => setCity(e.target.value as RentalCity)}>
            {RENTAL_CITIES.map((id) => (
              <option key={id} value={id}>
                {labels.cities[id]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={labelClass}>{labels.startLabel}</span>
          <input
            type="date"
            className={field}
            min={minDate}
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              if (endDate < e.target.value) setEndDate(e.target.value);
              setPicked(null);
            }}
            required
          />
        </label>
        <label>
          <span className={labelClass}>{labels.endLabel}</span>
          <input
            type="date"
            className={field}
            min={startDate || minDate}
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPicked(null);
            }}
            required
          />
        </label>
        <button type="submit" className="laora-dest-cta laora-dest-cta--charcoal h-11 px-5">
          {labels.search}
        </button>
      </form>

      {!days ? (
        <p className="mt-4 font-sans text-sm text-red-800" role="alert">
          {labels.days.replace("{n}", "1–14")}
        </p>
      ) : null}

      <ul className="mt-8 grid gap-4">
        {vehicles.map((car) => {
          const active = picked === car.slug;
          return (
            <li
              key={car.slug}
              className={`paper-shadow grid gap-4 rounded-xl border bg-white p-4 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:items-center sm:p-5 ${
                active ? "border-gold/70 ring-1 ring-gold/30" : "border-stone-200/90"
              }`}
            >
              <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-parchment">
                <Image
                  src={car.image}
                  alt={car.name}
                  fill
                  className="object-cover"
                  sizes="(min-width: 640px) 176px, 100vw"
                />
              </div>
              <div>
                <p className="font-sans text-[10px] font-semibold tracking-[0.16em] text-gold uppercase">
                  {car.typeLabel}
                </p>
                <h2 className="font-display mt-1 text-2xl text-charcoal">{car.name}</h2>
                {car.description ? (
                  <p className="mt-2 font-sans text-sm leading-relaxed text-charcoal/72">{car.description}</p>
                ) : null}
                <p className="mt-2 font-sans text-sm text-charcoal/65">
                  {fill(labels.seats, { n: car.seats })}
                  <span className="mx-1.5 text-stone-300">·</span>
                  {fill(labels.bags, { n: car.bags })}
                  <span className="mx-1.5 text-stone-300">·</span>
                  {labels.withDriver}
                  <span className="mx-1.5 text-stone-300">·</span>
                  {labels.cities[city]}
                </p>
              </div>
              <div className="flex flex-col items-start justify-between gap-3 sm:items-end">
                <p className="font-display text-2xl text-charcoal">
                  {money(car.usdPerDay)}
                  <span className="ml-2 font-sans text-xs font-normal text-charcoal/50">{labels.perDay}</span>
                </p>
                <button
                  type="button"
                  disabled={!days}
                  onClick={() => {
                    setPicked(car.slug);
                    setError(null);
                    requestAnimationFrame(() =>
                      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
                    );
                  }}
                  className="laora-dest-cta laora-dest-cta--charcoal px-5 py-2.5 disabled:opacity-50"
                >
                  {labels.select}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {vehicle && days ? (
        <form ref={formRef} onSubmit={onSubmit} className="laora-tour-book mt-8 p-5 sm:p-6">
          <p className="laora-dest-kicker">{labels.selected}</p>
          <h2 className="font-display mt-1 text-2xl text-charcoal">{vehicle.name}</h2>
          <p className="mt-2 font-sans text-sm text-charcoal/65">
            {labels.cities[city]} · {startDate} → {endDate} · {fill(labels.days, { n: days })}
          </p>
          <div className="laora-tour-avail-result-grand mt-4">
            <p className="font-sans text-[10px] tracking-[0.16em] text-parchment/70 uppercase">{labels.total}</p>
            <p className="font-display text-3xl">{totalLabel}</p>
            <p className="mt-1 font-sans text-[11px] text-parchment/75">{labels.taxesNote}</p>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <span className={labelClass}>{labels.pickup}</span>
              <PlacesAddressInput
                searchEnabled={placesSearchEnabled}
                value={pickup}
                onChange={setPickup}
                placeholder={labels.pickupPlaceholder}
                required
                inputClassName={field}
                id="car-rental-pickup"
                autocompleteHint={placesSearchEnabled ? labels.mapsSearchHint : labels.mapsSearchFallback}
              />
              <label className="mt-3 block">
                <span className={labelClass}>{labels.pickupDetailTitle}</span>
                <p className="mt-1 font-sans text-xs text-charcoal/55">{labels.pickupDetailHint}</p>
                <textarea
                  className={`${field} resize-none`}
                  rows={3}
                  value={pickupDetail}
                  onChange={(e) => setPickupDetail(e.target.value)}
                  placeholder={labels.pickupDetailPlaceholder}
                  id="car-rental-pickup-detail"
                />
              </label>
            </div>
            <label>
              <span className={labelClass}>{labels.name}</span>
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label>
              <span className={labelClass}>{labels.email}</span>
              <input type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="sm:col-span-2">
              <span className={labelClass}>{labels.phone}</span>
              <input className={field} value={phone} onChange={(e) => setPhone(e.target.value)} required minLength={8} />
            </label>
            <label className="sm:col-span-2">
              <span className={labelClass}>{labels.notes}</span>
              <textarea
                className={`${field} resize-none`}
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={labels.notesPlaceholder}
              />
            </label>
          </div>
          {error ? (
            <p className="mt-4 font-sans text-sm text-red-800" role="alert">
              {error}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="laora-dest-cta bg-gold px-6 py-3 text-charcoal disabled:opacity-60"
            >
              {submitting ? labels.submitting : labels.pay}
            </button>
            <button
              type="button"
              onClick={() => setPicked(null)}
              className="font-sans text-xs text-charcoal/55 underline decoration-gold/40 underline-offset-2"
            >
              {labels.change}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
