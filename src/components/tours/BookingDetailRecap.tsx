import Link from "next/link";
import { fill } from "@/lib/strings/fill-template";

export type BookingDetailRecapLabels = {
  date: string;
  taxesIncluded: string;
  includesSummary: string;
  adultsPriceLine: string;
  childrenPriceLine: string;
  changeGuestsDate: string;
  continueCta: string;
};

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

export function BookingDetailRecap({
  formattedTourDate,
  adults,
  children,
  displayPrice,
  childDisplayPrice,
  vipUpgradeLabel,
  adultSubtotal,
  childSubtotal,
  totalLabel,
  capacityMessage,
  capacityTone,
  features,
  labels,
  checkoutHref,
  editHref,
  onEditClick,
  checkoutDisabled,
}: {
  formattedTourDate: string;
  adults: number;
  children: number;
  displayPrice: string;
  childDisplayPrice?: string;
  vipUpgradeLabel?: string;
  adultSubtotal: string;
  childSubtotal: string | null;
  totalLabel: string;
  capacityMessage: string | null;
  capacityTone: "ok" | "warn" | "full";
  features: readonly string[];
  labels: BookingDetailRecapLabels;
  checkoutHref: string;
  editHref?: string;
  onEditClick?: () => void;
  checkoutDisabled?: boolean;
}) {
  return (
  <div>
    <div className="laora-tour-avail-result !mt-0">
      <div className="laora-tour-avail-result-head flex flex-wrap items-center justify-between gap-2">
        <p className="font-sans text-sm font-semibold text-charcoal">{labels.date}</p>
        <p className="font-display text-right text-base text-charcoal sm:text-lg">{formattedTourDate}</p>
      </div>
      <div className="laora-tour-avail-result-lines space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-sans text-sm text-charcoal/80">
          <span>{fill(labels.adultsPriceLine, { count: adults, price: displayPrice })}</span>
          <span className="font-semibold text-gold tabular-nums">{adultSubtotal}</span>
        </div>
        {children > 0 && childSubtotal ? (
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-sans text-sm text-charcoal/80">
            <span>{fill(labels.childrenPriceLine, { count: children, price: childDisplayPrice || displayPrice })}</span>
            <span className="font-semibold text-gold tabular-nums">{childSubtotal}</span>
          </div>
        ) : null}
        {vipUpgradeLabel ? (
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-sans text-sm text-charcoal/80">
            <span>VIP</span>
            <span className="font-semibold text-gold tabular-nums">+{vipUpgradeLabel}</span>
          </div>
        ) : null}
        {capacityMessage ? (
          <p
            className={`pt-1 font-sans text-xs ${
              capacityTone === "full" ? "text-red-800" : capacityTone === "warn" ? "text-amber-900" : "text-charcoal/55"
            }`}
            role="status"
          >
            {capacityMessage}
          </p>
        ) : null}
      </div>
      <div className="laora-tour-avail-result-grand">
        <p className="font-display text-2xl tracking-tight tabular-nums">{totalLabel}</p>
        <p className="mt-1 font-sans text-[11px] text-parchment/75">* {labels.taxesIncluded}</p>
      </div>
    </div>

    {features.length > 0 ? (
      <div className="mt-4">
        <p className="font-sans text-sm font-semibold text-charcoal">{labels.includesSummary}</p>
        <ul className="mt-2 space-y-2">
          {features.map((feature) => (
            <li key={feature} className="flex gap-2 font-sans text-xs text-charcoal/78">
              <CheckIcon />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>
    ) : null}

    <Link
      href={checkoutHref}
      aria-disabled={checkoutDisabled}
      tabIndex={checkoutDisabled ? -1 : undefined}
      className={`laora-dest-cta mt-5 block w-full bg-gold py-3.5 text-center font-sans text-sm font-semibold tracking-[0.06em] text-charcoal !shadow-md hover:!brightness-105 ${
        checkoutDisabled ? "pointer-events-none !bg-stone-300 !text-stone-500" : ""
      }`}
    >
      {labels.continueCta}
    </Link>
    {onEditClick ? (
      <button
        type="button"
        onClick={onEditClick}
        className="mt-3 w-full text-center font-sans text-xs text-charcoal/55 underline decoration-gold/50 underline-offset-2 hover:text-charcoal"
      >
        {labels.changeGuestsDate}
      </button>
    ) : editHref ? (
      <Link
        href={editHref}
        className="mt-3 block w-full text-center font-sans text-xs text-charcoal/55 underline decoration-gold/50 underline-offset-2 hover:text-charcoal"
      >
        {labels.changeGuestsDate}
      </Link>
    ) : null}
  </div>
  );
}