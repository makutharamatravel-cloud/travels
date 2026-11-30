import Link from "next/link";
import { PopularToursBackdrop } from "@/components/decor/PopularToursBackdrop";
import { SectionIntro } from "@/components/layout/SectionIntro";
import { SiteShell } from "@/components/SiteShell";
import { PopularTourCard } from "@/components/tours/PopularTourCard";
import { TourSearchBar } from "@/components/tours/TourSearchBar";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { isBookableDate } from "@/lib/booking/lead-time";
import { listTimeSlots } from "@/lib/booking/time-occupancy";
import { getVisitorPricing } from "@/lib/currency/visitor-pricing";
import {
  filterPackages,
  getPackages,
  paginatePackages,
  type TourPackage,
} from "@/lib/sheets/packages";

export const instant = false;

const PAGE_SIZE = 6;

type SearchParams = {
  location?: string;
  duration?: string;
  date?: string;
  dayType?: string;
  page?: string;
  q?: string;
};

type Props = { searchParams: Promise<SearchParams> };

export async function generateMetadata() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return { title: `${dict.site.nav[0].label} | ${dict.site.name}` };
}

function tabHref(base: URLSearchParams, dayType: "all" | "day_trip" | "multi_day") {
  const params = new URLSearchParams(base);
  if (dayType === "all") params.delete("dayType");
  else params.set("dayType", dayType);
  params.delete("page");
  const q = params.toString();
  return `/journeys${q ? `?${q}` : ""}`;
}

export default async function JourneysPage({ searchParams }: Props) {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const copy = dict.journeysListPage;
  const sp = await searchParams;

  const page = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);
  const dayType =
    sp.dayType === "day_trip" || sp.dayType === "multi_day" ? sp.dayType : ("all" as const);

  const allPackages = await getPackages(locale);
  const filtered = filterPackages(allPackages, {
    location: sp.location,
    duration: sp.duration,
    q: sp.q,
    dayType,
    page,
    pageSize: PAGE_SIZE,
  });
  const bookableDate = sp.date && isBookableDate(sp.date) ? sp.date : undefined;
  const openOnDate = bookableDate ? await toursWithOpenPickup(filtered, bookableDate) : filtered;
  const { items, totalPages } = paginatePackages(openOnDate, page, PAGE_SIZE);

  const baseParams = new URLSearchParams();
  if (sp.location) baseParams.set("location", sp.location);
  if (sp.duration) baseParams.set("duration", sp.duration);
  if (sp.q) baseParams.set("q", sp.q);
  if (bookableDate) baseParams.set("date", bookableDate);
  if (dayType !== "all") baseParams.set("dayType", dayType);

  const bookQuery = bookableDate ? `date=${encodeURIComponent(bookableDate)}` : undefined;
  const availabilityDate = bookableDate;
  const availabilityLabels = availabilityDate
    ? {
        fullyBooked: dict.toursList.timesClosed,
        loading: dict.journeysDetailPage.calendarLoading,
        timesOpen: dict.toursList.timesOpen,
      }
    : undefined;
  const pricing = await getVisitorPricing();

  const cardLabels = {
    perPerson: dict.tourCard.perPerson,
    bookNow: dict.tourCard.bookNow,
    percentOff: dict.tourCard.percentOff,
    reserve: dict.tourCard.reserveDetail,
    save: dict.tourCard.save,
    reviews: dict.tourCard.reviews,
    durationHalf: dict.tourSearch.durationHalf,
    durationFull: dict.tourSearch.durationFull,
  };

  const tabs = (
    [
      ["all", dict.toursList.tabsAll] as const,
      ["day_trip", dict.toursList.tabsDay] as const,
      ["multi_day", dict.toursList.tabsMulti] as const,
    ] as const
  ).filter(([value]) => value !== "multi_day" || allPackages.some((pkg) => pkg.dayType === "multi_day"));

  return (
    <SiteShell>
      <section className="laora-dest-section relative scroll-mt-[var(--site-header-offset)] overflow-hidden border-b border-stone-200 bg-parchment">
        <PopularToursBackdrop />

        <div className="relative z-[1] mx-auto max-w-6xl">
          <SectionIntro
            eyebrow={copy.eyebrow}
            title={copy.title}
            titleScript={copy.titleScript}
            subtitle={copy.intro}
            bordered={false}
            className="max-w-2xl"
          />

          <div className="mt-8">
            <TourSearchBar labels={dict.tourSearch} />
          </div>

          {availabilityDate ? (
            <p
              className="laora-dest-body mt-4 rounded-xl border border-gold/35 bg-white/85 px-4 py-3 text-sm text-charcoal/80 shadow-sm"
              role="status"
            >
              {dict.toursList.availabilityDateBanner.replace("{date}", availabilityDate)}
            </p>
          ) : null}

          <div
            className="mt-6 inline-flex flex-wrap gap-0.5 rounded-full border border-stone-200 bg-white p-0.5 shadow-sm"
            role="tablist"
            aria-label={copy.title}
          >
            {tabs.map(([value, label]) => {
              const active = dayType === value;
              return (
                <Link
                  key={value}
                  href={tabHref(baseParams, value)}
                  role="tab"
                  aria-selected={active}
                  className={`laora-dest-kicker rounded-full px-4 py-2 !tracking-[0.1em] transition ${
                    active
                      ? "bg-charcoal !text-parchment shadow-md"
                      : "!text-charcoal/60 hover:bg-stone-50 hover:!text-charcoal"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </div>

          {items.length === 0 ? (
            <p className="laora-dest-body mt-10 rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center">
              {dict.toursList.empty}
            </p>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {items.map((pkg: TourPackage) => (
                <PopularTourCard
                  key={pkg.slug}
                  pkg={pkg}
                  labels={cardLabels}
                  displayPrice={pricing.formatPrice(pkg.price)}
                  displayCompareAt={pkg.priceCompareAt ? pricing.formatPrice(pkg.priceCompareAt) : undefined}
                  bookQuery={bookQuery}
                  availabilityDate={availabilityDate}
                  availabilityLabels={availabilityLabels}
                />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
              {page > 1 ? (
                <Link
                  href={`/journeys?${new URLSearchParams({ ...Object.fromEntries(baseParams), page: String(page - 1) })}`}
                  className="rounded-md border border-stone-200 bg-white px-3 py-2 font-sans text-xs font-semibold text-charcoal hover:border-gold/50"
                >
                  {dict.toursList.prev}
                </Link>
              ) : null}
              <span className="font-sans text-sm text-charcoal/60">
                {dict.toursList.page} {page} / {totalPages}
              </span>
              {page < totalPages ? (
                <Link
                  href={`/journeys?${new URLSearchParams({ ...Object.fromEntries(baseParams), page: String(page + 1) })}`}
                  className="rounded-md border border-stone-200 bg-white px-3 py-2 font-sans text-xs font-semibold text-charcoal hover:border-gold/50"
                >
                  {dict.toursList.next}
                </Link>
              ) : null}
            </nav>
          ) : null}
        </div>
      </section>
    </SiteShell>
  );
}

/** Keep a tour when at least one shared pickup time still fits 2 guests. */
async function toursWithOpenPickup(packages: TourPackage[], date: string): Promise<TourPackage[]> {
  const open = await Promise.all(
    packages.map(async (pkg) => {
      const slots = await listTimeSlots({
        date,
        packageSlug: pkg.slug,
        transport: "shared",
        bucket: pkg.durationBucket,
        need: 2,
      });
      return slots.some((slot) => slot.available);
    }),
  );
  return packages.filter((_, index) => open[index]);
}