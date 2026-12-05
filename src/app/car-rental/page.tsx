import Link from "next/link";
import { CarRentalBrowser } from "@/components/car-rental/CarRentalBrowser";
import { PageIntro } from "@/components/layout/PageIntro";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { RENTAL_VEHICLES } from "@/lib/car-rental/catalog";
import { isCarRentalPublic } from "@/lib/car-rental/public-feature";
import { getVisitorPricing } from "@/lib/currency/visitor-pricing";
import { getPriceAdjustments } from "@/lib/pricing/adjustments";

export const instant = false;

export async function generateMetadata() {
  const locale = await getLocale();
  const page = getDictionary(locale).carRentalPage;
  return {
    title: `${page.title} | ${getDictionary(locale).site.name}`,
    description: page.intro,
  };
}

type Props = { searchParams: Promise<{ q?: string }> };

function rentalNeedle(query: string): string {
  return query
    .replace(/\b(car|cars|rental|rent|vehicle|vehicles|mobil|sewa|vip)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export default async function CarRentalPage({ searchParams }: Props) {
  const locale = await getLocale();
  const page = getDictionary(locale).carRentalPage;
  const rentalPublic = await isCarRentalPublic();

  if (!rentalPublic) {
    return (
      <SiteShell>
        <section className="px-6 py-14 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <PageIntro eyebrow={page.eyebrow} title={page.comingSoonTitle} subtitle={page.comingSoonBody} />
            <Link href="/contact" className="laora-dest-cta laora-dest-cta--charcoal mt-10 inline-block px-6 py-3">
              {page.comingSoonCta}
            </Link>
          </div>
        </section>
      </SiteShell>
    );
  }

  const query = ((await searchParams).q ?? "").trim();
  const needle = rentalNeedle(query);
  const pricing = await getVisitorPricing();
  const perUsd = pricing.unitInVisitorCurrency("1") || 1;
  const adjustments = await getPriceAdjustments();
  const carBySlug = new Map(adjustments.cars.map((car) => [car.slug, car]));

  const catalog = RENTAL_VEHICLES.map((car) => {
    const row = carBySlug.get(car.slug);
    const description =
      (locale === "id" ? row?.descId || row?.descEn : row?.descEn || row?.descId)?.trim() ?? "";
    return {
      slug: car.slug,
      name: car.name,
      typeLabel: locale === "id" ? car.typeId : car.typeEn,
      seats: car.seats,
      bags: car.bags,
      usdPerDay: row?.usdPerDay ?? car.usdPerDay,
      image: row?.image ?? car.image,
      description: description || undefined,
    };
  });
  const matched = needle
    ? catalog.filter(
        (car) =>
          car.name.toLowerCase().includes(needle) ||
          car.slug.includes(needle) ||
          car.typeLabel.toLowerCase().includes(needle),
      )
    : catalog;
  const vehicles = matched.length > 0 ? matched : catalog;
  const placesSearchEnabled = Boolean(process.env.GEOAPIFY_API_KEY?.trim());

  return (
    <SiteShell>
      <section className="px-6 py-14 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-4xl">
          <PageIntro eyebrow={page.eyebrow} title={page.title} subtitle={page.intro} />
          {needle && matched.length === 0 ? (
            <p className="mt-4 font-sans text-sm text-charcoal/70" role="status">
              {page.noVehicleMatch.replace("{q}", query)}
            </p>
          ) : null}
          <CarRentalBrowser
            vehicles={vehicles}
            currency={pricing.currency}
            perUsd={perUsd}
            placesSearchEnabled={placesSearchEnabled}
            labels={{
              cityLabel: page.cityLabel,
              startLabel: page.startLabel,
              endLabel: page.endLabel,
              search: page.search,
              perDay: page.perDay,
              seats: page.seats,
              bags: page.bags,
              withDriver: page.withDriver,
              select: page.select,
              selected: page.selected,
              days: page.days,
              total: page.total,
              taxesNote: page.taxesNote,
              pickup: page.pickup,
              pickupPlaceholder: page.pickupPlaceholder,
              mapsSearchHint: page.mapsSearchHint,
              mapsSearchFallback: page.mapsSearchFallback,
              pickupDetailTitle: page.pickupDetailTitle,
              pickupDetailHint: page.pickupDetailHint,
              pickupDetailPlaceholder: page.pickupDetailPlaceholder,
              pickupDetailNoteLabel: page.pickupDetailNoteLabel,
              name: page.name,
              email: page.email,
              phone: page.phone,
              notes: page.notes,
              notesPlaceholder: page.notesPlaceholder,
              pay: page.pay,
              submitting: page.submitting,
              change: page.change,
              cities: page.cities,
            }}
          />

          <section className="mt-14">
            <h2 className="font-display text-2xl text-charcoal">{page.whyTitle}</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-3">
              {page.why.map((item) => (
                <li key={item.title} className="rounded-xl border border-stone-200/90 bg-white p-5">
                  <h3 className="font-display text-lg text-charcoal">{item.title}</h3>
                  <p className="mt-2 font-sans text-sm leading-relaxed text-charcoal/70">{item.body}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-14 grid gap-8 sm:grid-cols-2">
            <div>
              <h2 className="font-display text-2xl text-charcoal">{page.termsTitle}</h2>
              <ul className="mt-4 space-y-2">
                {page.included.map((line) => (
                  <li key={line} className="font-sans text-sm text-charcoal/80">
                    ✓ {line}
                  </li>
                ))}
              </ul>
            </div>
            <ul className="mt-2 space-y-2 sm:mt-12">
              {page.excluded.map((line) => (
                <li key={line} className="font-sans text-sm text-charcoal/60">
                  × {line}
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/journeys" className="laora-dest-cta laora-dest-cta--charcoal px-6 py-3">
              {page.ctaBook}
            </Link>
            <Link href="/contact" className="laora-dest-cta laora-dest-cta--outline px-6 py-3">
              {page.ctaContact}
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
