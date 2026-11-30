"use client";

import Link from "next/link";
import { useState } from "react";

type Stop = Readonly<{ title: string; body: string }>;
type Faq = Readonly<{ q: string; a: string }>;

type Props = {
  stops: readonly Stop[];
  excludes: readonly string[];
  faq: readonly Faq[];
  relatedSlugs: { slug: string; name: string }[];
  labels: {
    itineraryTitle: string;
    excludesTitle: string;
    faqTitle: string;
    relatedTitle: string;
    bookTitle: string;
    bookHint: string;
    checkAvailability: string;
    adults: string;
    children: string;
    date: string;
    privateUpgrade: string;
    privateBody: string;
    keepShared: string;
    yesPrivate: string;
  };
  bookBaseHref: string;
  packageSlug: string;
};

export function JourneyDetailExtras({
  stops,
  excludes,
  faq,
  relatedSlugs,
  labels,
  bookBaseHref,
  packageSlug,
}: Props) {
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [date, setDate] = useState("");
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [transport, setTransport] = useState<"shared" | "vip">("shared");

  function bookHref() {
    const params = new URLSearchParams({ package: packageSlug });
    if (date) params.set("date", date);
    params.set("guests", String(adults + children));
    if (transport === "vip") params.set("transport", "vip");
    return `${bookBaseHref}?${params}`;
  }

  const sidebar = (
    <div className="border border-stone-200 bg-parchment p-6 shadow-sm">
      <h2 className="font-display text-xl text-charcoal">{labels.bookTitle}</h2>
      <p className="mt-2 font-sans text-xs text-charcoal/60">{labels.bookHint}</p>
      <label className="mt-5 block">
        <span className="font-sans text-[10px] font-semibold tracking-[0.15em] text-charcoal/55 uppercase">
          {labels.adults}
        </span>
        <div className="mt-1 flex items-center gap-3">
          <Counter value={adults} min={1} onChange={setAdults} />
        </div>
      </label>
      <label className="mt-4 block">
        <span className="font-sans text-[10px] font-semibold tracking-[0.15em] text-charcoal/55 uppercase">
          {labels.children}
        </span>
        <div className="mt-1 flex items-center gap-3">
          <Counter value={children} min={0} onChange={setChildren} />
        </div>
      </label>
      <label className="mt-4 block">
        <span className="font-sans text-[10px] font-semibold tracking-[0.15em] text-charcoal/55 uppercase">
          {labels.date}
        </span>
        <input
          type="date"
          className="mt-1 w-full border border-stone-300 px-3 py-2 font-sans text-sm"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <button
        type="button"
        onClick={() => setUpgradeOpen(true)}
        className="mt-4 w-full border border-gold/50 py-2 font-sans text-[10px] tracking-[0.12em] text-charcoal uppercase"
      >
        {labels.privateUpgrade}
      </button>
      <Link
        href={bookHref()}
        className="mt-4 block bg-charcoal py-3 text-center font-sans text-[10px] font-semibold tracking-[0.18em] text-parchment uppercase"
      >
        {labels.checkAvailability}
      </Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-6 pb-20 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-[1fr_320px] lg:gap-16">
        <div>
          <h2 className="font-display text-2xl text-charcoal">{labels.itineraryTitle}</h2>
          <ol className="mt-8 space-y-6 border-l border-gold/40 pl-6">
            {stops.map((stop) => (
              <li key={stop.title}>
                <h3 className="font-display text-lg text-charcoal">{stop.title}</h3>
                <p className="mt-2 font-sans text-sm leading-relaxed text-charcoal/75">{stop.body}</p>
              </li>
            ))}
          </ol>

          {excludes.length > 0 ? (
            <>
              <h2 className="font-display mt-14 text-2xl text-charcoal">{labels.excludesTitle}</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 font-sans text-sm text-charcoal/70">
                {excludes.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </>
          ) : null}

          <h2 className="font-display mt-14 text-2xl text-charcoal">{labels.faqTitle}</h2>
          <FaqAccordion faq={faq} />
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-24">{sidebar}</div>
        </div>
      </div>

      <div className="mt-10 lg:hidden">{sidebar}</div>

      {relatedSlugs.length > 0 ? (
        <section className="mt-16 border-t border-stone-200 pt-12">
          <h2 className="font-display text-2xl text-charcoal">{labels.relatedTitle}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {relatedSlugs.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/journeys/${r.slug}`}
                  className="block border border-stone-200 bg-parchment px-4 py-3 font-sans text-sm text-charcoal hover:border-gold/50"
                >
                  {r.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {upgradeOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4">
          <div className="max-w-md border border-stone-200 bg-parchment p-6">
            <h3 className="font-display text-xl text-charcoal">{labels.privateUpgrade}</h3>
            <p className="mt-3 font-sans text-sm text-charcoal/75">{labels.privateBody}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setTransport("shared");
                  setUpgradeOpen(false);
                }}
                className="border border-charcoal/40 px-4 py-2 font-sans text-[10px] tracking-[0.12em] uppercase"
              >
                {labels.keepShared}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTransport("vip");
                  setUpgradeOpen(false);
                }}
                className="bg-charcoal px-4 py-2 font-sans text-[10px] tracking-[0.12em] text-parchment uppercase"
              >
                {labels.yesPrivate}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Counter({
  value,
  min,
  onChange,
}: {
  value: number;
  min: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="h-9 w-9 border border-stone-300"
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        −
      </button>
      <span className="w-8 text-center font-sans text-sm">{value}</span>
      <button type="button" className="h-9 w-9 border border-stone-300" onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}

function FaqAccordion({ faq }: { faq: readonly Faq[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <ul className="mt-6 divide-y divide-stone-200 border border-stone-200">
      {faq.map((item, i) => (
        <li key={item.q}>
          <button
            type="button"
            className="flex w-full items-center justify-between px-4 py-4 text-left font-sans text-sm font-medium text-charcoal"
            onClick={() => setOpen(open === i ? null : i)}
          >
            {item.q}
            <span className="text-gold">{open === i ? "−" : "+"}</span>
          </button>
          {open === i ? (
            <p className="border-t border-stone-100 px-4 pb-4 font-sans text-sm leading-relaxed text-charcoal/75">
              {item.a}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}