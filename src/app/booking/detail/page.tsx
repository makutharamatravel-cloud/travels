import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BookingDetailForm } from "@/components/booking/BookingDetailForm";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { isBookableDate } from "@/lib/booking/lead-time";
import { listTimeSlots } from "@/lib/booking/time-occupancy";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import { getVisitorPackageQuotes, getVisitorPricing } from "@/lib/currency/visitor-pricing";
import { getPriceAdjustments } from "@/lib/pricing/adjustments";
import { getTourQuote, roundVisitorMoney, vipFeeInVisitorCurrency } from "@/lib/pricing/get-tour-quote";
import { fill } from "@/lib/strings/fill-template";
import { parseTourBookingQuery, type ParsedTourBookingQuery } from "@/lib/tours/booking-query";
import { tourBookingEditHref } from "@/lib/tours/tour-links";
import { getPackageBySlug } from "@/lib/sheets/packages";

export const instant = false;

type Props = {
  searchParams: Promise<{
    package?: string;
    date?: string;
    guests?: string;
    adults?: string;
    children?: string;
    transport?: string;
  }>;
};

export async function generateMetadata() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return { title: `${dict.bookingDetailPage.title} | ${dict.site.name}` };
}

function formatTourDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(`${iso}T12:00:00`));
}

export default async function BookingDetailPage({ searchParams }: Props) {
  const sp = await searchParams;
  const parsed = parseTourBookingQuery(sp);
  if (!parsed) {
    redirect("/journeys");
  }

  const locale = await getLocale();
  const dict = getDictionary(locale);
  const copy = dict.bookingDetailPage;

  const pkg = await getPackageBySlug(parsed.packageSlug, locale);
  if (!pkg) notFound();

  const pricing = await getVisitorPricing();
  const quotes = await getVisitorPackageQuotes([pkg]);

  const dateLocale = locale === "id" ? "id-ID" : "en-US";
  const formattedTourDate = formatTourDate(parsed.date, dateLocale);

  const adjustments = await getPriceAdjustments();
  const booking: ParsedTourBookingQuery = {
    ...parsed,
    transport: adjustments.vipEnabled && parsed.transport === "vip" ? "vip" : "shared",
  };
  const quote = await getTourQuote({
    packageSlug: parsed.packageSlug,
    adults: parsed.adults,
    children: parsed.children,
    legacyPriceDisplay: pkg.price,
  });
  const unitPrice = roundVisitorMoney(quote.adultUnit);
  const displayPrice =
    unitPrice > 0 ? formatMoneyLocalized(unitPrice, quote.currency) : pricing.formatPrice(pkg.price);
  const vipFee =
    booking.transport === "vip" ? await vipFeeInVisitorCurrency(adjustments.vipUpgradeUsd) : 0;
  const guestTotal = roundVisitorMoney(quote.guestTotal);
  const subtotalLabel = guestTotal > 0 ? formatMoneyLocalized(guestTotal, quote.currency) : "—";
  const totalLabel = formatMoneyLocalized(guestTotal + vipFee, quote.currency);
  const vipFeeLabel = vipFee > 0 ? formatMoneyLocalized(vipFee, quotes.currency) : null;

  const slots = await listTimeSlots({
    date: parsed.date,
    packageSlug: parsed.packageSlug,
    transport: booking.transport,
    bucket: pkg.durationBucket,
    need: booking.transport === "vip" ? 1 : parsed.guests,
  });
  const chosen = slots.find((slot) => slot.time === parsed.startTime);
  let capacityMessage: string | null = null;
  let capacityTone: "ok" | "warn" | "full" = "ok";

  if (!isBookableDate(parsed.date)) {
    capacityTone = "full";
    capacityMessage = dict.booking.leadTimeClosed;
  } else if (!parsed.startTime || !chosen || !chosen.available) {
    capacityTone = "full";
    capacityMessage = dict.booking.fullyBooked;
  } else {
    const unit = booking.transport === "vip" ? dict.booking.unitVip : dict.booking.unitShared;
    capacityTone = chosen.remaining <= 2 ? "warn" : "ok";
    capacityMessage = fill(dict.booking.slotsLeft, {
      remaining: chosen.remaining,
      capacity: chosen.capacity,
      unit,
    });
  }

  const queryInput = {
    packageSlug: parsed.packageSlug,
    date: parsed.date,
    guests: parsed.guests,
    adults: parsed.adults,
    children: parsed.children,
    transport: booking.transport,
    startTime: parsed.startTime,
  };

  const transportLabel =
    booking.transport === "vip" ? copy.transportVip : copy.transportShared;

  const placesSearchEnabled = Boolean(process.env.GEOAPIFY_API_KEY?.trim());

  return (
    <SiteShell>
      <article className="laora-tour-detail min-h-[70vh] px-6 py-10 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-6xl">
          <Link
            href={tourBookingEditHref(parsed.packageSlug, queryInput)}
            className="font-sans text-[10px] font-medium tracking-[0.2em] text-charcoal/55 uppercase transition hover:text-charcoal"
          >
            ← {copy.backToTour}
          </Link>
          <p className="laora-dest-kicker mt-6">{copy.eyebrow}</p>
          <h1 className="font-display mt-1 text-3xl text-charcoal sm:text-4xl">{copy.title}</h1>
          <p className="mt-2 max-w-2xl font-sans text-sm leading-relaxed text-charcoal/65">{copy.intro}</p>

          <BookingDetailForm
            pkg={pkg}
            query={booking}
            formattedTourDate={formattedTourDate}
            displayPrice={displayPrice}
            unitPrice={unitPrice}
            currency={quote.currency}
            subtotalLabel={subtotalLabel}
            totalLabel={totalLabel}
            vipFeeLabel={vipFeeLabel}
            capacityBlocked={capacityTone === "full"}
            capacityMessage={capacityMessage}
            transportLabel={transportLabel}
            labels={copy}
            bookingLabels={dict.booking}
            editHref={tourBookingEditHref(parsed.packageSlug, queryInput)}
            placesSearchEnabled={placesSearchEnabled}
          />
        </div>
      </article>
    </SiteShell>
  );
}