"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BookingDetailRecap } from "@/components/tours/BookingDetailRecap";
import { JourneyDetailReviews } from "@/components/tours/JourneyDetailReviews";
import { earliestBookableIso, isBookableDate } from "@/lib/booking/lead-time";
import { normalizeStartTime } from "@/lib/booking/time-slots";
import {
  TourBookingCalendar,
  type TourBookingCalendarPanel,
  type TourCalendarLabels,
} from "@/components/tours/TourBookingCalendar";
import {
  clearVisitorPanelCache,
  fetchVisitorBookingPanel,
} from "@/lib/booking/visitor-panel-client";
import { TourBookingTrust } from "@/components/tours/TourBookingTrust";
import { PackageImageCarousel } from "@/components/tours/PackageImageCarousel";
import { TourItineraryMap } from "@/components/tours/TourItineraryMap";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import { useTourQuote } from "@/lib/pricing/use-tour-quote";
import type { TourGuestReview, TourItineraryStop } from "@/lib/tours/itinerary-types";
import type { TourPackage } from "@/lib/sheets/packages";
import { tourBookingDetailHref } from "@/lib/tours/tour-links";

type Faq = Readonly<{ q: string; a: string }>;

export type JourneyDetailLabels = {
  backToAll: string;
  mostPopularLabel: string;
  descriptionFallback: string;
  includedTitle: string;
  excludesTitle: string;
  faqTitle: string;
  itineraryTitle: string;
  bookTitle: string;
  bookHint: string;
  checkAvailability: string;
  availabilityEyebrow: string;
  availabilityIntro: string;
  pickDateFirst: string;
  pickupTime: string;
  noTimes: string;
  timesLoading: string;
  continueToBook: string;
  bookNowCta: string;
  checkingAvailability: string;
  taxesIncluded: string;
  includesSummary: string;
  changeGuestsDate: string;
  adultsPriceLine: string;
  childrenPriceLine: string;
  trustRefund: string;
  trustPayLater: string;
  trustFlexible: string;
  adults: string;
  children: string;
  date: string;
  privateUpgrade: string;
  vipUpgradeNote: string;
  vipSelected: string;
  privateBody: string;
  keepShared: string;
  yesPrivate: string;
  reviewsLink: string;
  metaLocation: string;
  metaDuration: string;
  metaGuide: string;
  metaAvailability: string;
  metaAvailabilityValue: string;
  metaGuideValue: string;
  overviewTitle: string;
  listTab: string;
  mapTab: string;
  estimatedTotal: string;
  perGuest: string;
  priceFromLargeGroup: string;
  tierSavings: string;
  tierChildNote: string;
  quoteUpdating: string;
  includedBadge: string;
  mapCaption: string;
  openInMaps: string;
  mapSelectStop: string;
  perPerson: string;
  mobileBookFrom: string;
  mobileBookCta: string;
  calendar: TourCalendarLabels;
};

type ReviewLabels = {
  title: string;
  basedOn: string;
  verifiedGuest: string;
  share?: string;
  shareHref?: string;
};

type TimeSlotRow = {
  time: string;
  available: boolean;
  remaining: number;
  capacity: number;
  booked?: boolean;
};

type AvailabilityLabels = {
  statusOpen: string;
  statusBooked: string;
  statusClosed: string;
  pickupTimeInvalid: string;
  availabilityCheckFailed: string;
  availabilityQuotaFailed: string;
  unitShared: string;
  unitVip: string;
};

function fill(template: string, vars: Record<string, string | number>) {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    template,
  );
}

export function JourneyDetailView({
  pkg,
  displayPrice,
  displayCompareAt,
  unitPrice,
  currency,
  stops,
  excludes,
  faq,
  reviews,
  reviewLabels,
  labels,
  availabilityLabels,
  packageSlug,
  dateLocale = "en-US",
  vipUpgradeAmount = 0,
  vipEnabled = true,
}: {
  pkg: TourPackage;
  displayPrice: string;
  displayCompareAt: string | null;
  unitPrice: number;
  currency: string;
  stops: readonly TourItineraryStop[];
  excludes: readonly string[];
  faq: readonly Faq[];
  reviews: readonly TourGuestReview[];
  reviewLabels: ReviewLabels;
  labels: JourneyDetailLabels;
  availabilityLabels: AvailabilityLabels;
  packageSlug: string;
  dateLocale?: string;
  /** Visitor-currency amount added once when VIP is selected. */
  vipUpgradeAmount?: number;
  /** When false, the private VIP car option is hidden and bookings stay on a shared car. */
  vipEnabled?: boolean;
}) {
  const searchParams = useSearchParams();
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const { quote, loading: quoteLoading, error: quoteError } = useTourQuote(packageSlug, adults, children);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [timeSlots, setTimeSlots] = useState<TimeSlotRow[]>([]);
  const [loadedSlotsKey, setLoadedSlotsKey] = useState("");
  const [panelDaysByDate, setPanelDaysByDate] = useState<
    Record<string, { date: string; capacity: number; used: number; remaining: number; departures?: { time: string; remaining: number }[] }>
  >({});
  const [panelLoading, setPanelLoading] = useState(false);
  const [panelError, setPanelError] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState("");
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [transport, setTransport] = useState<"shared" | "vip">("shared");
  const [itineraryTab, setItineraryTab] = useState<"list" | "map">("list");
  const [availabilityChecked, setAvailabilityChecked] = useState(false);
  const [checking, setChecking] = useState(false);
  const [capacityMessage, setCapacityMessage] = useState<string | null>(null);
  const [capacityTone, setCapacityTone] = useState<"ok" | "warn" | "full">("ok");
  const [mobileBarVisible, setMobileBarVisible] = useState(false);
  const mobileBookingRef = useRef<HTMLDivElement>(null);
  const scrollSentinelRef = useRef<HTMLDivElement>(null);
  const panelRequest = useRef(0);

  useEffect(() => {
    if (!vipEnabled) {
      setTransport("shared");
      setUpgradeOpen(false);
    }
  }, [vipEnabled]);

  const guestCount = adults + children;
  const effectiveAdultUnit = quote?.adultUnit ?? unitPrice;
  const effectiveChildUnit = quote?.childUnit ?? 0;
  const vipFee = transport === "vip" ? vipUpgradeAmount : 0;
  const vipUpgradeLabel =
    vipUpgradeAmount > 0 ? formatMoneyLocalized(vipUpgradeAmount, currency) : "";
  const guestSubtotal =
    quote?.guestTotal ??
    (effectiveAdultUnit > 0
      ? effectiveAdultUnit * adults + effectiveChildUnit * children
      : unitPrice * adults);
  const totalLabel = useMemo(() => {
    if (guestSubtotal <= 0 && vipFee <= 0) return "—";
    return formatMoneyLocalized(guestSubtotal + vipFee, currency);
  }, [guestSubtotal, vipFee, currency]);

  const perGuestLabel =
    quote?.adultUnitLabel && quote.adultUnit > 0 ? quote.adultUnitLabel : displayPrice;
  const priceLines = [
    adults > 0 && perGuestLabel
      ? fill(labels.adultsPriceLine, { count: adults, price: perGuestLabel })
      : null,
    children > 0 && (quote?.childUnitLabel || effectiveChildUnit > 0)
      ? fill(labels.childrenPriceLine, {
          count: children,
          price: quote?.childUnitLabel || formatMoneyLocalized(effectiveChildUnit, currency),
        })
      : null,
    vipFee > 0 && vipUpgradeLabel ? `+ ${vipUpgradeLabel}` : null,
  ].filter((line): line is string => Boolean(line));

  const tierSavingsLine = useMemo(() => {
    if (!quote?.usesTiers || !quote.tierLabel || quote.savingsPercent <= 0) return null;
    return fill(labels.tierSavings, {
      tier: quote.tierLabel,
      percent: quote.savingsPercent,
    });
  }, [quote, labels.tierSavings]);

  const minDate = useMemo(() => earliestBookableIso(), []);

  const slotsQueryKey = useMemo(
    () => `${date}|${packageSlug}|${transport}|${guestCount}|${pkg.durationBucket}`,
    [date, packageSlug, transport, guestCount, pkg.durationBucket],
  );

  function failCheckFromApi(error?: string) {
    const quota = (error ?? "").toLowerCase().includes("quota");
    setAvailabilityChecked(false);
    setCapacityTone("full");
    setCapacityMessage(quota ? availabilityLabels.availabilityQuotaFailed : availabilityLabels.availabilityCheckFailed);
  }

  function applySlotCheck(slots: TimeSlotRow[]) {
    const pickup = normalizeStartTime(startTime);
    if (pickup && pickup !== startTime) setStartTime(pickup);
    const slot = slots.find((item) => item.time === pickup);
    if (!slot || !slot.available) {
      setAvailabilityChecked(false);
      setCapacityTone("full");
      setCapacityMessage(
        slots.length === 0 || !slot?.available
          ? availabilityLabels.statusClosed
          : availabilityLabels.pickupTimeInvalid,
      );
      return;
    }
    setAvailabilityChecked(true);
    setCapacityTone("ok");
    setCapacityMessage(slot.booked ? availabilityLabels.statusBooked : availabilityLabels.statusOpen);
  }

  const formattedTourDate = useMemo(() => {
    if (!date) return "";
    return new Intl.DateTimeFormat(dateLocale, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(`${date}T12:00:00`));
  }, [date, dateLocale]);

  const summaryFeatures = useMemo(() => pkg.features.slice(0, 4), [pkg.features]);

  function bookHref() {
    if (!date) return "/journeys";
    return tourBookingDetailHref({
      packageSlug,
      date,
      guests: guestCount,
      adults,
      children,
      transport,
      startTime,
    });
  }

  useEffect(() => {
    setAvailabilityChecked(false);
    setCapacityMessage(null);
    setCapacityTone("ok");
  }, [date, adults, children, transport, startTime]);

  const loadBookingPanel = useCallback(
    async (month: string) => {
      if (!month) return;
      const requestId = ++panelRequest.current;
      setPanelLoading(true);
      setPanelError(false);
      try {
        const dateForSlots = date && date.startsWith(month) ? date : undefined;
        const result = await fetchVisitorBookingPanel({
          packageSlug,
          transport,
          month,
          date: dateForSlots,
          guests: guestCount,
          bucket: pkg.durationBucket,
        });
        if (requestId !== panelRequest.current) return;
        const map: typeof panelDaysByDate = {};
        for (const day of result.days) map[day.date] = day;
        setPanelDaysByDate(map);
        if (result.slots) {
          setTimeSlots(result.slots);
          setLoadedSlotsKey(slotsQueryKey);
          setStartTime((current) => {
            const normalized = normalizeStartTime(current);
            return result.slots!.some((slot) => slot.time === normalized && slot.available) ? normalized : "";
          });
        } else if (!dateForSlots) {
          setTimeSlots([]);
          setLoadedSlotsKey("");
        }
        setPanelError(false);
      } catch {
        if (requestId !== panelRequest.current) return;
        setPanelError(true);
        setPanelDaysByDate({});
        if (date) setTimeSlots([]);
      } finally {
        if (requestId === panelRequest.current) setPanelLoading(false);
      }
    },
    [date, packageSlug, transport, guestCount, pkg.durationBucket, slotsQueryKey],
  );

  const onCalendarMonthChange = useCallback((month: string) => {
    setCalendarMonth((prev) => (prev === month ? prev : month));
  }, []);

  useEffect(() => {
    if (!calendarMonth) return;
    void loadBookingPanel(calendarMonth);
  }, [calendarMonth, loadBookingPanel]);

  const calendarPanel = useMemo((): TourBookingCalendarPanel => {
    return {
      daysByDate: panelDaysByDate,
      loading: panelLoading,
      error: panelError,
      onMonthChange: onCalendarMonthChange,
      onRetry: () => {
        clearVisitorPanelCache();
        void loadBookingPanel(calendarMonth);
      },
    };
  }, [
    panelDaysByDate,
    panelLoading,
    panelError,
    onCalendarMonthChange,
    loadBookingPanel,
    calendarMonth,
  ]);

  async function resolveTimeSlots(): Promise<TimeSlotRow[] | null> {
    if (loadedSlotsKey === slotsQueryKey && timeSlots.length > 0) {
      return timeSlots;
    }
    const month = date?.slice(0, 7);
    if (!date || !month) {
      failCheckFromApi();
      return null;
    }
    try {
      const result = await fetchVisitorBookingPanel({
        packageSlug,
        transport,
        month,
        date,
        guests: guestCount,
        bucket: pkg.durationBucket,
      });
      if (!result.slots) {
        failCheckFromApi();
        return null;
      }
      setTimeSlots(result.slots);
      setLoadedSlotsKey(slotsQueryKey);
      return result.slots;
    } catch (err) {
      failCheckFromApi(err instanceof Error ? err.message : undefined);
      return null;
    }
  }

  async function handleCheckAvailability() {
    if (!date || !isBookableDate(date) || !startTime || checking) return;
    if (panelLoading && timeSlots.length === 0) return;
    setChecking(true);
    setCapacityMessage(null);
    try {
      let slots =
        loadedSlotsKey === slotsQueryKey && timeSlots.length > 0 ? timeSlots : null;
      if (!slots) {
        slots = await resolveTimeSlots();
      }
      if (!slots) return;
      applySlotCheck(slots);
    } catch {
      failCheckFromApi();
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    const qDate = searchParams.get("date")?.trim();
    const qGuests = Number.parseInt(searchParams.get("guests") ?? "", 10);
    const qTime = normalizeStartTime(searchParams.get("time"));
    if (qDate && isBookableDate(qDate)) setDate(qDate);
    else if (qDate) setDate("");
    if (Number.isFinite(qGuests) && qGuests > 0) setAdults(Math.max(1, qGuests));
    if (qTime) setStartTime(qTime);
  }, [searchParams]);

  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash !== "#book") return;
    const isMobile = window.matchMedia("(max-width: 1023px)").matches;
    const target = isMobile
      ? document.getElementById("tour-mobile-booking")
      : document.getElementById("book");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  useEffect(() => {
    const bookingEl = mobileBookingRef.current;
    const sentinelEl = scrollSentinelRef.current;
    if (!bookingEl || !sentinelEl) return;

    const mq = window.matchMedia("(max-width: 1023px)");
    let pastOverview = false;
    let bookingInView = false;

    const sync = () => {
      setMobileBarVisible(mq.matches && pastOverview && !bookingInView);
    };

    const sentinelObserver = new IntersectionObserver(([entry]) => {
      pastOverview = !entry.isIntersecting;
      sync();
    }, { threshold: 0 });

    const bookingObserver = new IntersectionObserver(
      ([entry]) => {
        bookingInView = entry.isIntersecting;
        sync();
      },
      { threshold: 0.08, rootMargin: "0px 0px -72px 0px" },
    );

    sentinelObserver.observe(sentinelEl);
    bookingObserver.observe(bookingEl);

    const onMq = () => sync();
    mq.addEventListener("change", onMq);
    return () => {
      sentinelObserver.disconnect();
      bookingObserver.disconnect();
      mq.removeEventListener("change", onMq);
    };
  }, []);

  const bookingCard = (
    <div className="laora-tour-book overflow-hidden">
      <div className="laora-tour-book-header px-4 py-3 pl-5 sm:px-5 sm:py-3.5 sm:pl-6">
        <p className="laora-dest-kicker">{labels.availabilityEyebrow}</p>
        <h2 className="font-display mt-0.5 text-lg text-charcoal sm:text-xl">{labels.bookTitle}</h2>
        <p className="mt-1.5 font-sans text-[11px] leading-snug text-charcoal/58 line-clamp-2 sm:text-xs sm:leading-relaxed">
          {labels.availabilityIntro}
        </p>
      </div>
      <div className="px-4 py-4 sm:px-5 sm:py-5 lg:px-4 lg:py-4">
        {availabilityChecked ? (
          <div className="space-y-1 border-b border-stone-200/80 pb-4">
            <p className="font-sans text-[9px] font-semibold tracking-[0.12em] text-charcoal/45 uppercase">
              {labels.perGuest}
            </p>
            <p className="font-display text-2xl leading-tight text-charcoal tabular-nums sm:text-[2.35rem]">
              {effectiveAdultUnit > 0
                ? formatMoneyLocalized(effectiveAdultUnit, currency)
                : displayPrice}
            </p>
            {displayCompareAt?.trim() ? (
              <p className="font-sans text-xs text-charcoal/45 line-through tabular-nums">{displayCompareAt}</p>
            ) : null}
            {pkg.priceNote ? (
              <p className="font-sans text-xs text-charcoal/50">{pkg.priceNote}</p>
            ) : null}
          </div>
        ) : null}

        {availabilityChecked ? (
          <TourAvailabilitySummary
            labels={labels}
            formattedTourDate={startTime ? `${formattedTourDate} · ${startTime}` : formattedTourDate}
            adults={adults}
            children={children}
            displayPrice={
              effectiveAdultUnit > 0
                ? formatMoneyLocalized(effectiveAdultUnit, currency)
                : displayPrice
            }
            childDisplayPrice={
              effectiveChildUnit > 0
                ? formatMoneyLocalized(effectiveChildUnit, currency)
                : displayPrice
            }
            unitPrice={effectiveAdultUnit}
            childUnitPrice={effectiveChildUnit}
            tierSavingsLine={tierSavingsLine}
            vipUpgradeLabel={transport === "vip" ? vipUpgradeLabel : ""}
            currency={currency}
            totalLabel={totalLabel}
            capacityMessage={capacityMessage}
            capacityTone={capacityTone}
            features={summaryFeatures}
            detailHref={bookHref()}
            onChangeSelection={() => {
              setAvailabilityChecked(false);
              setCapacityMessage(null);
            }}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-sans text-[10px] font-semibold tracking-[0.15em] text-charcoal/55 uppercase">
                  {labels.adults}
                </span>
                <div className="mt-1.5">
                  <GuestCounter value={adults} min={1} onChange={setAdults} />
                </div>
              </label>
              <label className="block">
                <span className="font-sans text-[10px] font-semibold tracking-[0.15em] text-charcoal/55 uppercase">
                  {labels.children}
                </span>
                <div className="mt-1.5">
                  <GuestCounter value={children} min={0} onChange={setChildren} />
                </div>
              </label>
            </div>

            {quoteLoading ? (
              <p className="mt-2 font-sans text-xs text-charcoal/45">{labels.quoteUpdating}</p>
            ) : null}
            {quoteError ? (
              <p className="mt-2 font-sans text-xs text-red-700/80">{quoteError}</p>
            ) : null}
            {tierSavingsLine ? (
              <p className="mt-2 font-sans text-xs text-emerald-800/90">{tierSavingsLine}</p>
            ) : null}
            {children > 0 && quote?.usesTiers ? (
              <p className="mt-1 font-sans text-[11px] text-charcoal/50">{labels.tierChildNote}</p>
            ) : null}

            <TourBookingCalendar
              packageSlug={packageSlug}
              transport={transport}
              guestNeed={guestCount}
              value={date}
              onChange={setDate}
              minDate={minDate}
              labels={labels.calendar}
              className="mt-3"
              panel={calendarPanel}
            />

            {date ? (
              <div className="mt-3">
                <p className="font-sans text-[10px] font-semibold tracking-[0.15em] text-charcoal/55 uppercase">
                  {labels.pickupTime}
                </p>
                {panelLoading && timeSlots.length === 0 ? (
                  <p className="mt-2 font-sans text-xs text-charcoal/50">{labels.timesLoading}</p>
                ) : timeSlots.length === 0 ? (
                  <p className="mt-2 font-sans text-xs text-charcoal/55">{labels.noTimes}</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {timeSlots.map((slot) => {
                      const selected = startTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setStartTime(slot.time)}
                          className={`rounded-full border px-3 py-1.5 font-sans text-xs tabular-nums ${
                            selected
                              ? "border-charcoal bg-charcoal text-parchment"
                              : slot.available
                                ? "border-stone-300 bg-white text-charcoal hover:border-gold"
                                : "cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400 line-through"
                          }`}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}

            <div
              className="mt-3 rounded-lg border border-stone-200/80 bg-white/70 px-3 py-3"
              aria-labelledby="booking-price-heading"
            >
              <div id="booking-price-heading" className="min-w-0">
                <p className="font-sans text-[9px] font-semibold tracking-[0.12em] text-charcoal/45 uppercase">
                  {labels.perGuest}
                </p>
                <p className="mt-1 font-display text-xl leading-tight text-charcoal tabular-nums">{perGuestLabel}</p>
                {displayCompareAt?.trim() && !quote?.usesTiers ? (
                  <p className="mt-0.5 font-sans text-[11px] leading-snug text-charcoal/45 line-through tabular-nums">
                    {displayCompareAt}
                  </p>
                ) : null}
                {quote?.tierLabel ? (
                  <p className="mt-1 font-sans text-[10px] text-charcoal/50">{quote.tierLabel}</p>
                ) : pkg.priceNote ? (
                  <p className="mt-1 font-sans text-[10px] text-charcoal/50">{pkg.priceNote}</p>
                ) : null}
              </div>
              {priceLines.length > 0 ? (
                <ul className="mt-3 space-y-1 border-t border-stone-200/70 pt-3">
                  {priceLines.map((line) => (
                    <li key={line} className="font-sans text-[11px] text-charcoal/60 tabular-nums">
                      {line}
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-stone-200/70 pt-3">
                <p className="min-w-0 font-sans text-[9px] font-semibold tracking-[0.12em] text-charcoal/45 uppercase">
                  {labels.estimatedTotal}
                </p>
                <p className="shrink-0 text-right font-display text-lg leading-tight text-charcoal tabular-nums">
                  {totalLabel}
                </p>
              </div>
            </div>

            {vipEnabled ? (
              <>
                <button
                  type="button"
                  onClick={() => setUpgradeOpen(true)}
                  className="laora-dest-cta laora-dest-cta--outline mt-3 w-full !border-gold/40 !bg-white/60 py-2 text-xs"
                >
                  {transport === "vip" ? labels.vipSelected : labels.privateUpgrade}
                  {vipUpgradeLabel ? ` · +${vipUpgradeLabel}` : ""}
                </button>
                {transport === "vip" && vipUpgradeLabel ? (
                  <p className="mt-1.5 text-center font-sans text-[11px] text-charcoal/55">{labels.vipUpgradeNote}</p>
                ) : null}
              </>
            ) : null}

            {capacityMessage ? (
              <p
                className={`mt-3 font-sans text-xs font-medium ${
                  capacityTone === "full" ? "text-red-800" : "text-charcoal/70"
                }`}
                role="alert"
              >
                {capacityMessage}
              </p>
            ) : null}

            {!date || !startTime ? (
              <p className="mt-2 text-center font-sans text-[11px] text-charcoal/55" role="status">
                {labels.pickDateFirst}
              </p>
            ) : null}

            <button
              type="button"
              onClick={() => void handleCheckAvailability()}
              disabled={!date || !startTime || checking}
              className="laora-dest-cta laora-dest-cta--charcoal mt-3 flex w-full items-center justify-center gap-2 py-3 disabled:!bg-stone-300 disabled:!text-stone-500"
            >
              {checking ? labels.checkingAvailability : labels.checkAvailability}
              {!checking ? <span aria-hidden>»</span> : null}
            </button>

            <TourBookingTrust
              compact
              labels={{
                refund: labels.trustRefund,
                payLater: labels.trustPayLater,
                flexible: labels.trustFlexible,
              }}
            />
          </>
        )}
      </div>
    </div>
  );

  const gallery = pkg.galleryImageUrls.length > 0 ? pkg.galleryImageUrls : pkg.heroImageUrl ? [pkg.heroImageUrl] : [];

  return (
    <article
      className={`laora-tour-detail overflow-visible pb-24 ${mobileBarVisible ? "max-lg:pb-32" : ""}`}
    >
      <section className="relative overflow-visible">
      <div className="laora-tour-hero-frame relative z-0 aspect-[21/9] min-h-[220px] w-full overflow-hidden bg-stone-200 sm:min-h-[280px] lg:min-h-[400px]">
        {gallery.length > 0 ? (
          <PackageImageCarousel images={gallery} />
        ) : (
          <h2 className="flex h-full items-center justify-center px-6 text-center font-sans text-sm text-charcoal/40">
            {pkg.location}
          </h2>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/90 via-charcoal/35 to-charcoal/10" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_70%_20%,rgb(201_162_78/0.12),transparent_55%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 mx-auto max-w-6xl px-6 pb-8 lg:px-8">
          <Link
            href="/journeys"
            className="pointer-events-auto font-sans text-[10px] font-medium tracking-[0.2em] text-parchment/80 uppercase transition hover:text-parchment"
          >
            ← {labels.backToAll}
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {pkg.popular ? (
              <span className="rounded-md bg-gold px-2.5 py-1 font-sans text-[9px] font-bold tracking-[0.15em] text-charcoal uppercase">
                {labels.mostPopularLabel}
              </span>
            ) : null}
            <span className="rounded-md border border-parchment/30 bg-charcoal/40 px-2.5 py-1 font-sans text-[9px] tracking-[0.14em] text-parchment uppercase backdrop-blur-sm">
              Makutharama studio
            </span>
          </div>
          <h1 className="font-display mt-3 max-w-4xl text-3xl leading-tight text-parchment sm:text-4xl lg:text-5xl">
            {pkg.name}
          </h1>
          <p className="mt-3 font-sans text-sm text-parchment/90">
            <span className="text-gold" aria-hidden>
              ★
            </span>{" "}
            {pkg.rating.toFixed(1)}
            {pkg.reviewCount > 0 ? (
              <>
                {" "}
                · {pkg.reviewCount} {labels.reviewsLink}
              </>
            ) : null}
            <span className="text-parchment/60"> · {pkg.location}</span>
          </p>
        </div>
      </div>

        <div className="relative z-20 mx-auto max-w-6xl px-6 lg:px-8">
          <div className="mt-5 grid grid-cols-2 gap-3 md:-mt-10 lg:-mt-12 lg:grid-cols-4">
            <MetaTile label={labels.metaLocation} value={pkg.location} />
            <MetaTile label={labels.metaDuration} value={pkg.durationLabel} />
            <MetaTile label={labels.metaGuide} value={labels.metaGuideValue} />
            <MetaTile label={labels.metaAvailability} value={labels.metaAvailabilityValue} />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 pt-8 lg:px-8 lg:pt-10">
        <div ref={scrollSentinelRef} className="h-px w-full" aria-hidden />

        <div className="mt-6 grid gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(300px,340px)] lg:items-start lg:gap-10 xl:gap-14">
          <aside
            ref={mobileBookingRef}
            id="tour-mobile-booking"
            className="order-first scroll-mt-[calc(var(--site-header-offset,5rem)+0.75rem)] lg:order-none lg:col-start-2 lg:row-start-1 lg:self-start"
          >
            <div
              id="book"
              className="scroll-mt-[calc(var(--site-header-offset,5rem)+0.75rem)] lg:laora-tour-book-stick lg:sticky lg:top-[calc(var(--site-header-offset,5.75rem)+0.5rem)] lg:max-h-[calc(100dvh-var(--site-header-offset,5.75rem)-1rem)] lg:overflow-y-auto lg:overscroll-contain"
            >
              {bookingCard}
            </div>
          </aside>

          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <section>
              <SectionTitle title={labels.overviewTitle} />
              <div className="laora-tour-overview px-5 py-5 sm:px-6 sm:py-6">
                <p className="max-w-3xl font-sans text-base leading-relaxed text-charcoal/82 sm:text-[1.05rem]">
                  {pkg.description || labels.descriptionFallback}
                </p>
              </div>
            </section>

            <section className="mt-14">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200/70 pb-3">
                <h2 className="font-display text-2xl text-charcoal sm:text-[1.65rem]">{labels.itineraryTitle}</h2>
                <div className="laora-tour-tabs inline-flex p-0.5">
                  <TabButton active={itineraryTab === "list"} onClick={() => setItineraryTab("list")}>
                    {labels.listTab}
                  </TabButton>
                  <TabButton active={itineraryTab === "map"} onClick={() => setItineraryTab("map")}>
                    {labels.mapTab}
                  </TabButton>
                </div>
              </div>

              {itineraryTab === "list" ? (
                <ol className="mt-8 flex flex-col gap-4">
                  {stops.map((stop, index) => (
                    <li
                      key={`${stop.title}-${index}`}
                      className="laora-tour-stop flex gap-4 p-4 sm:p-5"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold/30 via-gold/10 to-parchment font-display text-lg text-charcoal ring-2 ring-gold/25">
                        {index + 1}
                      </span>
                      <div className="min-w-0 pt-0.5">
                        <h3 className="font-display text-lg text-charcoal sm:text-xl">{stop.title}</h3>
                        <p className="mt-2 font-sans text-sm leading-relaxed text-charcoal/72">{stop.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <TourItineraryMap
                  stops={stops}
                  tourLocation={pkg.location}
                  mapCaption={labels.mapCaption}
                  openInMaps={labels.openInMaps}
                  selectStopHint={labels.mapSelectStop}
                />
              )}
            </section>

            <section className="mt-14">
              <SectionTitle title={labels.includedTitle} />
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {pkg.features.map((feature) => (
                  <li
                    key={feature}
                    className="laora-tour-include flex gap-3 px-4 py-3.5 font-sans text-sm text-charcoal/88"
                  >
                    <CheckIcon />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </section>

            {excludes.length > 0 ? (
              <section className="mt-14">
                <SectionTitle title={labels.excludesTitle} />
                <ul className="mt-5 space-y-2 rounded-xl border border-dashed border-stone-300/90 bg-white/50 px-5 py-4">
                  {excludes.map((x) => (
                    <li key={x} className="flex gap-2 font-sans text-sm text-charcoal/70">
                      <span className="text-charcoal/35" aria-hidden>
                        ×
                      </span>
                      {x}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {faq.length > 0 ? (
              <section className="mt-14">
                <SectionTitle title={labels.faqTitle} />
                <FaqAccordion faq={faq} />
              </section>
            ) : null}

            <JourneyDetailReviews
              rating={pkg.rating}
              reviewCount={pkg.reviewCount}
              reviews={reviews}
              labels={reviewLabels}
            />
          </div>

        </div>
      </div>

      {mobileBarVisible ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/20 bg-parchment/95 px-4 py-3 shadow-[0_-12px_40px_rgba(44,40,36,0.16)] backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-sans text-[10px] font-semibold tracking-[0.14em] text-charcoal/50 uppercase">
                {labels.mobileBookFrom}
              </p>
              <p className="font-display text-xl text-charcoal">{totalLabel}</p>
              <p className="truncate font-sans text-[11px] text-charcoal/50">
                {transport === "vip" && vipUpgradeLabel
                  ? `${labels.vipSelected} · +${vipUpgradeLabel}`
                  : priceLines[0] ?? `${guestCount} × ${perGuestLabel}`}
              </p>
            </div>
            {availabilityChecked ? (
              <Link
                href={bookHref()}
                className="shrink-0 rounded-lg bg-gold px-6 py-3 font-sans text-[11px] font-semibold tracking-[0.16em] text-charcoal uppercase"
              >
                {labels.bookNowCta}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (date && isBookableDate(date) && startTime) {
                    void handleCheckAvailability();
                    return;
                  }
                  document.getElementById("tour-mobile-booking")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                disabled={checking}
                className="shrink-0 rounded-lg bg-charcoal px-6 py-3 font-sans text-[11px] font-semibold tracking-[0.16em] text-parchment uppercase disabled:opacity-60"
              >
                {checking ? "…" : labels.checkAvailability}
              </button>
            )}
          </div>
        </div>
      ) : null}

      {vipEnabled && upgradeOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]">
          <div className="max-w-md rounded-xl border border-stone-200 bg-parchment p-6 shadow-xl">
            <h3 className="font-display text-xl text-charcoal">{labels.privateUpgrade}</h3>
            {vipUpgradeLabel ? (
              <p className="font-display mt-2 text-2xl text-charcoal">+{vipUpgradeLabel}</p>
            ) : null}
            <p className="mt-3 font-sans text-sm leading-relaxed text-charcoal/75">{labels.privateBody}</p>
            {vipUpgradeLabel ? (
              <p className="mt-2 font-sans text-xs text-charcoal/55">{labels.vipUpgradeNote}</p>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setTransport("shared");
                  setUpgradeOpen(false);
                }}
                className="rounded-lg border border-charcoal/35 px-4 py-2.5 font-sans text-[10px] tracking-[0.12em] uppercase"
              >
                {labels.keepShared}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTransport("vip");
                  setUpgradeOpen(false);
                }}
                className="rounded-lg bg-charcoal px-4 py-2.5 font-sans text-[10px] tracking-[0.12em] text-parchment uppercase"
              >
                {labels.yesPrivate}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}

function SectionTitle({
  title,
  className = "",
  bare,
}: {
  title: string;
  className?: string;
  bare?: boolean;
}) {
  if (bare) {
    return (
      <h2
        className={`font-display text-2xl text-charcoal sm:text-[1.65rem] ${className}`}
      >
        {title}
      </h2>
    );
  }
  return (
    <div className={`laora-tour-section-head ${className}`}>
      <h2 className="font-display text-2xl text-charcoal sm:text-[1.65rem]">{title}</h2>
    </div>
  );
}

function MetaTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="laora-tour-meta px-4 py-4 sm:px-5 sm:py-5">
      <p className="laora-dest-kicker !text-[0.625rem]">{label}</p>
      <p className="laora-dest-card-title mt-2 text-[1.125rem] leading-snug">{value}</p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-4 py-1.5 font-sans text-[11px] font-medium tracking-[0.08em] uppercase transition ${
        active ? "bg-charcoal text-parchment shadow-sm" : "text-charcoal/60 hover:text-charcoal"
      }`}
    >
      {children}
    </button>
  );
}

function GuestCounter({
  value,
  min,
  onChange,
}: {
  value: number;
  min: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white p-1 shadow-sm">
      <button
        type="button"
        className="flex h-9 w-9 items-center justify-center rounded-md font-sans text-lg text-charcoal transition hover:bg-stone-100"
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label="Decrease"
      >
        −
      </button>
      <span className="min-w-[2rem] text-center font-sans text-sm font-semibold tabular-nums">{value}</span>
      <button
        type="button"
        className="flex h-9 w-9 items-center justify-center rounded-md font-sans text-lg text-charcoal transition hover:bg-stone-100"
        onClick={() => onChange(value + 1)}
        aria-label="Increase"
      >
        +
      </button>
    </div>
  );
}

function TourAvailabilitySummary({
  labels,
  formattedTourDate,
  adults,
  children,
  displayPrice,
  childDisplayPrice,
  unitPrice,
  childUnitPrice,
  vipUpgradeLabel,
  currency,
  totalLabel,
  capacityMessage,
  capacityTone,
  features,
  detailHref,
  onChangeSelection,
  tierSavingsLine = null,
}: {
  labels: JourneyDetailLabels;
  formattedTourDate: string;
  adults: number;
  children: number;
  displayPrice: string;
  childDisplayPrice: string;
  unitPrice: number;
  childUnitPrice: number;
  tierSavingsLine?: string | null;
  vipUpgradeLabel: string;
  currency: string;
  totalLabel: string;
  capacityMessage: string | null;
  capacityTone: "ok" | "warn" | "full";
  features: readonly string[];
  detailHref: string;
  onChangeSelection: () => void;
}) {
  const adultSubtotal =
    unitPrice > 0 ? formatMoneyLocalized(unitPrice * adults, currency) : "—";
  const childSubtotal =
    childUnitPrice > 0 && children > 0 ? formatMoneyLocalized(childUnitPrice * children, currency) : null;

  return (
    <div className="mt-5">
      {tierSavingsLine ? (
        <p className="mb-2 font-sans text-xs text-emerald-800/90">{tierSavingsLine}</p>
      ) : null}
      <BookingDetailRecap
        formattedTourDate={formattedTourDate}
        adults={adults}
        children={children}
        displayPrice={displayPrice}
        childDisplayPrice={childDisplayPrice}
        vipUpgradeLabel={vipUpgradeLabel}
        adultSubtotal={adultSubtotal}
        childSubtotal={childSubtotal}
        totalLabel={totalLabel}
        capacityMessage={capacityMessage}
        capacityTone={capacityTone}
        features={features}
        labels={{
          date: labels.calendar.date,
          taxesIncluded: labels.taxesIncluded,
          includesSummary: labels.includesSummary,
          adultsPriceLine: labels.adultsPriceLine,
          childrenPriceLine: labels.childrenPriceLine,
          changeGuestsDate: labels.changeGuestsDate,
          continueCta: labels.bookNowCta,
        }}
        checkoutHref={detailHref}
        onEditClick={onChangeSelection}
        checkoutDisabled={capacityTone === "full"}
      />
    </div>
  );
}

function CheckIcon() {
  return (
    <svg className="mt-0.5 h-4 w-4 shrink-0 text-gold" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function FaqAccordion({ faq }: { faq: readonly Faq[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <ul className="paper-shadow mt-6 overflow-hidden rounded-xl border border-stone-200/90 bg-white divide-y divide-stone-200">
      {faq.map((item, i) => (
        <li key={item.q}>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left font-sans text-sm font-medium text-charcoal transition hover:bg-parchment/40"
            onClick={() => setOpen(open === i ? null : i)}
          >
            {item.q}
            <span className="shrink-0 font-sans text-gold">{open === i ? "−" : "+"}</span>
          </button>
          {open === i ? (
            <p className="border-t border-gold/15 bg-parchment/30 px-4 pb-4 pt-3 font-sans text-sm leading-relaxed text-charcoal/75">
              {item.a}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}