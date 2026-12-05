import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JourneyDetailInspiration } from "@/components/tours/JourneyDetailInspiration";
import { JourneyDetailRelated } from "@/components/tours/JourneyDetailRelated";
import { JourneyDetailView } from "@/components/tours/JourneyDetailView";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getVisitorPackageQuotes, getVisitorPricing } from "@/lib/currency/visitor-pricing";
import { getPriceAdjustments } from "@/lib/pricing/adjustments";
import { listGuestFeedbackByTour, mergeTourReviewStats } from "@/lib/sheets/guest-feedback";
import { getPackageBySlug, getPackages } from "@/lib/sheets/packages";
import { getInspirationPageCopy } from "@/lib/sheets/inspiration";
import { pickInspirationSlugs } from "@/lib/tours/itinerary-types";

export const instant = false;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const pkg = await getPackageBySlug(slug, locale);
  if (!pkg) return { title: "Journey not found" };
  return { title: `${pkg.name} | The Grand Voyage` };
}

export default async function JourneyDetailPage({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const pkg = await getPackageBySlug(slug, locale);
  if (!pkg) notFound();

  const detail = dict.journeysDetailPage;
  const tourExtra = dict.tourDetails[slug as keyof typeof dict.tourDetails];
  const allPackages = await getPackages(locale);
  const related = allPackages.filter((p) => p.slug !== slug).slice(0, 3);

  const pricing = await getVisitorPricing();
  const quotes = await getVisitorPackageQuotes([pkg, ...related]);
  const adjustments = await getPriceAdjustments();
  const perUsd = pricing.unitInVisitorCurrency("1") || 1;
  const vipUpgradeAmount = Math.round(adjustments.vipUpgradeUsd * perUsd);

  const stops =
    pkg.stops.length > 0
      ? pkg.stops
      : tourExtra?.stops && tourExtra.stops.length > 0
        ? tourExtra.stops
        : [
            {
              title: pkg.name,
              body: pkg.description || detail.descriptionFallback,
            },
          ];

  const excludes =
    pkg.excludes.length > 0
      ? pkg.excludes
      : tourExtra?.excludes && tourExtra.excludes.length > 0
        ? tourExtra.excludes
        : detail.defaultExcludes;

  const faq = pkg.faq.length > 0 ? pkg.faq : tourExtra?.faq && tourExtra.faq.length > 0 ? tourExtra.faq : detail.defaultFaq;

  const staticReviews =
    tourExtra && "reviews" in tourExtra && tourExtra.reviews.length > 0
      ? tourExtra.reviews
      : detail.defaultReviews;

  const guestFeedback = await listGuestFeedbackByTour(slug);
  const reviewStats = mergeTourReviewStats(pkg, staticReviews, guestFeedback, locale);
  const pkgForDisplay = {
    ...pkg,
    rating: reviewStats.rating,
    reviewCount: reviewStats.reviewCount,
  };

  const inspirationSlugs = pickInspirationSlugs(
    slug,
    pkg.location,
    tourExtra && "relatedInspiration" in tourExtra ? tourExtra.relatedInspiration : undefined,
  );
  const inspirationPage = await getInspirationPageCopy(locale);
  const inspirationPosts = inspirationSlugs
    .map((s) => inspirationPage.posts.find((p) => p.slug === s))
    .filter((p): p is (typeof inspirationPage.posts)[number] => Boolean(p))
    .slice(0, 3);

  const compareBySlug: Record<string, string | null> = {};
  for (const p of related) {
    compareBySlug[p.slug] = quotes.compareBySlug?.[p.slug] ?? null;
  }

  return (
    <SiteShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-6 py-24 font-sans text-sm text-charcoal/50">Loading…</div>
        }
      >
        <JourneyDetailView
          pkg={pkgForDisplay}
          packageSlug={slug}
          displayPrice={quotes.priceBySlug[slug] ?? pricing.formatPrice(pkg.price)}
        displayCompareAt={quotes.compareBySlug?.[slug] ?? null}
        unitPrice={quotes.unitBySlug[slug] ?? 0}
        currency={quotes.currency}
        stops={stops}
        excludes={excludes}
        faq={faq}
        reviews={reviewStats.reviews}
        reviewLabels={{
          title: detail.reviewsTitle,
          basedOn: detail.reviewsBasedOn,
          verifiedGuest: detail.verifiedGuest,
          share: detail.reviewsShare,
          shareHref: `/feedback?tour=${encodeURIComponent(slug)}`,
        }}
        availabilityLabels={{
          slotsLeft: dict.booking.slotsLeft,
          fullyBooked: dict.booking.fullyBooked,
          notEnoughSeats: dict.booking.notEnoughSeats,
          pickupTimeInvalid: dict.booking.pickupTimeInvalid,
          availabilityCheckFailed: dict.booking.availabilityCheckFailed,
          availabilityQuotaFailed: dict.booking.availabilityQuotaFailed,
          unitShared: dict.booking.unitShared,
          unitVip: dict.booking.unitVip,
        }}
        labels={{
          backToAll: dict.journeysListPage.backToAll.replace(/^←\s*/, ""),
          mostPopularLabel: dict.journeys.mostPopularLabel,
          descriptionFallback: detail.descriptionFallback,
          includedTitle: detail.includedTitle,
          excludesTitle: detail.excludesTitle,
          faqTitle: detail.faqTitle,
          itineraryTitle: detail.itineraryTitle,
          bookTitle: detail.bookTitle,
          bookHint: detail.bookHint,
          checkAvailability: detail.checkAvailability,
          availabilityEyebrow: detail.availabilityEyebrow,
          availabilityIntro: detail.availabilityIntro,
          pickDateFirst: detail.pickDateFirst,
          pickupTime: detail.pickupTime,
          noTimes: detail.noTimes,
          timesLoading: detail.timesLoading,
          continueToBook: detail.continueToBook,
          bookNowCta: detail.bookNowCta,
          checkingAvailability: detail.checkingAvailability,
          taxesIncluded: detail.taxesIncluded,
          includesSummary: detail.includesSummary,
          changeGuestsDate: detail.changeGuestsDate,
          adultsPriceLine: detail.adultsPriceLine,
          childrenPriceLine: detail.childrenPriceLine,
          trustRefund: detail.trustRefund,
          trustPayLater: detail.trustPayLater,
          trustFlexible: detail.trustFlexible,
          adults: detail.adults,
          children: detail.children,
          date: detail.date,
          privateUpgrade: detail.privateUpgrade,
          vipUpgradeNote: detail.vipUpgradeNote,
          vipSelected: detail.vipSelected,
          privateBody: detail.privateBody,
          keepShared: detail.keepShared,
          yesPrivate: detail.yesPrivate,
          reviewsLink: detail.reviewsLink,
          metaLocation: detail.metaLocation,
          metaDuration: detail.metaDuration,
          metaGuide: detail.metaGuide,
          metaAvailability: detail.metaAvailability,
          metaAvailabilityValue: detail.metaAvailabilityValue,
          metaGuideValue: detail.metaGuideValue,
          overviewTitle: detail.overviewTitle,
          listTab: detail.listTab,
          mapTab: detail.mapTab,
          estimatedTotal: detail.estimatedTotal,
          perGuest: detail.perGuest,
          priceFromLargeGroup: detail.priceFromLargeGroup,
          tierSavings: detail.tierSavings,
          tierChildNote: detail.tierChildNote,
          quoteUpdating: detail.quoteUpdating,
          includedBadge: detail.includedBadge,
          mapCaption: detail.mapCaption,
          openInMaps: detail.openInMaps,
          mapSelectStop: detail.mapSelectStop,
          perPerson: dict.tourCard.perPerson,
          mobileBookFrom: detail.mobileBookFrom,
          mobileBookCta: detail.mobileBookCta,
          calendar: {
            date: detail.date,
            prevMonth: detail.calendarPrevMonth,
            nextMonth: detail.calendarNextMonth,
            legendAvailable: detail.calendarLegendAvailable,
            legendLimited: detail.calendarLegendLimited,
            legendFull: detail.calendarLegendFull,
            legendClosed: detail.calendarLegendClosed,
            noneOpen: detail.calendarNoneOpen,
            spotsLeft: detail.calendarSpotsLeft,
            usage: detail.calendarUsage,
            legendBooked: detail.calendarLegendBooked,
            slotsPerTimeLegend: detail.calendarSlotsPerTimeLegend,
            pickDateForSlots: detail.calendarPickDateForSlots,
            loading: detail.calendarLoading,
            error: detail.calendarError,
            retry: detail.calendarRetry,
          },
        }}
        dateLocale={locale === "id" ? "id-ID" : "en-US"}
        vipUpgradeAmount={adjustments.vipEnabled ? vipUpgradeAmount : 0}
        vipEnabled={adjustments.vipEnabled}
        />
      </Suspense>
      <JourneyDetailInspiration
        title={detail.inspirationRelatedTitle}
        readMore={dict.inspirationPage.readMore}
        posts={inspirationPosts}
      />
      <JourneyDetailRelated
        title={detail.relatedTitle}
        packages={related}
        priceBySlug={quotes.priceBySlug}
        compareBySlug={compareBySlug}
        discountBySlug={quotes.discountBySlug}
        labels={{
          perPerson: dict.tourCard.perPerson,
          bookNow: dict.tourCard.bookNow,
          percentOff: dict.tourCard.percentOff,
          reserve: dict.tourCard.reserveDetail,
          save: dict.tourCard.save,
          reviews: dict.tourCard.reviews,
          durationHalf: dict.tourSearch.durationHalf,
          durationFull: dict.tourSearch.durationFull,
        }}
      />
    </SiteShell>
  );
}