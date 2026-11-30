type TrustLabels = {
  refund: string;
  payLater: string;
  flexible: string;
};

function RefundIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 10h10a5 5 0 015 5v0a5 5 0 01-5 5H6M3 10l3.5-3.5M3 10l3.5 3.5"
      />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 3v2M16 3v2M4 9h16M6 5h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2z"
      />
    </svg>
  );
}

function FlexibleIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12l2 2 4-4m5 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

const ITEMS = [
  { key: "refund" as const, Icon: RefundIcon },
  { key: "payLater" as const, Icon: CalendarIcon },
  { key: "flexible" as const, Icon: FlexibleIcon },
];

export function TourBookingTrust({ labels, compact }: { labels: TrustLabels; compact?: boolean }) {
  return (
    <ul
      className={`border-t border-stone-200/80 ${compact ? "mt-3 space-y-2 pt-3" : "mt-5 space-y-3 pt-5"}`}
      aria-label="Booking guarantees"
    >
      {ITEMS.map(({ key, Icon }) => (
        <li key={key} className="flex gap-2.5">
          <span
            className={`flex shrink-0 items-center justify-center rounded-lg border border-gold/25 bg-parchment/90 text-charcoal/75 ${
              compact ? "h-7 w-7" : "h-9 w-9"
            }`}
          >
            <Icon />
          </span>
          <p className={`font-sans leading-snug text-charcoal/75 ${compact ? "pt-0.5 text-[10px]" : "pt-1.5 text-xs"}`}>
            {labels[key]}
          </p>
        </li>
      ))}
    </ul>
  );
}