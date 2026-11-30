import Image from "next/image";
import Link from "next/link";
import { RevealOnScroll } from "@/components/decor/RevealOnScroll";
import { SectionIntro } from "@/components/layout/SectionIntro";
import {
  TransportModeIcon,
  transportIconKind,
  type TransportIconKind,
} from "@/components/destinations/TransportModeIcon";
import type { CityTransportMode } from "@/lib/destinations/city-profile-types";
import type { Dictionary } from "@/i18n/messages/en";

type Ui = Dictionary["destinationCityUi"];

function categoryLabel(kind: TransportIconKind, ui: Ui): string {
  switch (kind) {
    case "rail":
    case "commuter":
      return ui.transportCategoryRail;
    case "brt":
      return ui.transportCategoryBrt;
    case "app":
      return ui.transportCategoryApp;
    case "taxi":
      return ui.transportCategoryTaxi;
  }
}

function formatModesCount(template: string, n: number): string {
  return template.replaceAll("{n}", String(n));
}

export function DestinationCityTransportSection({
  title,
  intro,
  modes,
  heroImage,
  ui,
}: {
  title: string;
  intro: string;
  modes: CityTransportMode[];
  heroImage: string;
  ui: Ui;
}) {
  return (
    <section className="laora-dest-section relative overflow-hidden border-t border-stone-200 bg-white">
      <div className="laora-popular-tours-bg pointer-events-none absolute inset-0 opacity-55" aria-hidden />
      <div
        className="pointer-events-none absolute -right-20 top-1/3 h-80 w-80 rounded-full bg-gold/[0.06] blur-3xl"
        aria-hidden
      />

      <div className="relative mx-auto max-w-6xl">
        <RevealOnScroll>
          <SectionIntro
            eyebrow={ui.transportEyebrow}
            title={title}
            titleScript={ui.transportTitleScript}
            subtitle={intro}
            aside={
              <Link
                href="/car-rental"
                className="laora-dest-kicker pb-0.5 !text-charcoal transition hover:!text-gold"
              >
                {ui.transportCarRentalCta} →
              </Link>
            }
          />
        </RevealOnScroll>

        <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-7 lg:items-start">
          <RevealOnScroll className="order-2 lg:order-1">
            <article className="overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-sm">
              <Link href="/car-rental" className="group relative block h-36 overflow-hidden bg-stone-200 sm:h-40">
                <Image
                  src={heroImage}
                  alt=""
                  fill
                  className="object-cover transition duration-700 group-hover:scale-[1.04]"
                  sizes="(max-width: 1024px) 100vw, 480px"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/25 to-charcoal/10" />
                <span className="laora-dest-kicker absolute top-4 left-4 rounded-lg bg-gold px-3 py-1.5 !text-charcoal shadow-lg ring-2 ring-white/90">
                  VIP
                </span>
                <CarRentalPulse />
                <CarRentalRouteDecor />
                <div className="absolute inset-x-0 bottom-0 p-3.5">
                  <p className="laora-dest-kicker !text-gold">{ui.transportCarRentalEyebrow}</p>
                  <p className="mt-0.5 font-display text-lg leading-tight text-parchment">
                    {ui.transportCarRentalCardTitle}
                  </p>
                </div>
              </Link>

              <div className="border-t border-stone-100 p-4">
                <p className="laora-dest-body">{ui.transportCarRentalCardBody}</p>
                <ul className="mt-3 space-y-2">
                  {ui.transportCarRentalBullets.map((line) => (
                    <li key={line} className="flex gap-2 laora-dest-body">
                      <span className="text-gold" aria-hidden>
                        ✓
                      </span>
                      {line}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <Link href="/car-rental" className="laora-dest-cta laora-dest-cta--charcoal flex-1">
                    {ui.transportCarRentalCta} →
                  </Link>
                  <Link href="/contact" className="laora-dest-cta laora-dest-cta--outline flex-1">
                    {ui.transportCarRentalSecondary}
                  </Link>
                </div>
              </div>
            </article>
          </RevealOnScroll>

          <div className="order-1 lg:order-2">
            <RevealOnScroll delayMs={20}>
              <p className="laora-dest-kicker mb-3 inline-flex rounded-full border border-gold/25 bg-parchment/80 px-2.5 py-1 !text-charcoal/65">
                {formatModesCount(ui.transportModesCount, modes.length)}
              </p>
            </RevealOnScroll>

            <ol className="space-y-2">
              {modes.map((mode, index) => {
                const kind = transportIconKind(mode.title);
                return (
                  <RevealOnScroll key={mode.title} delayMs={40 + index * 35}>
                    <li className="laora-city-fact-card flex gap-3 rounded-xl border border-stone-200/90 bg-parchment/30 p-3">
                      <div className="relative shrink-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200/80 bg-white">
                          <TransportModeIcon kind={kind} className="h-6 w-6" />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="laora-dest-kicker !text-charcoal/40">{String(index + 1).padStart(2, "0")}</span>
                          <h3 className="laora-dest-card-title !text-lg">{mode.title}</h3>
                          <span className="laora-dest-kicker rounded border border-gold/25 px-1.5 py-0.5 !text-[0.6rem] !text-charcoal/50">
                            {categoryLabel(kind, ui)}
                          </span>
                        </div>
                        <p className="laora-dest-body mt-1">{mode.body}</p>
                      </div>
                    </li>
                  </RevealOnScroll>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function CarRentalPulse() {
  return (
    <span
      className="pointer-events-none absolute top-4 right-4 flex h-2.5 w-2.5 items-center justify-center"
      aria-hidden
    >
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold/40 opacity-70" />
      <span className="relative h-2 w-2 rounded-full bg-gold" />
    </span>
  );
}

function CarRentalRouteDecor() {
  return (
    <svg
      className="pointer-events-none absolute right-6 bottom-20 h-16 w-24 text-parchment/25"
      viewBox="0 0 96 64"
      fill="none"
      aria-hidden
    >
      <path
        d="M4 48 Q28 20 52 36 T92 28"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="4 6"
      />
      <circle cx="4" cy="48" r="3" fill="currentColor" className="text-gold/80" />
      <circle cx="92" cy="28" r="3" fill="currentColor" className="text-gold" />
    </svg>
  );
}
