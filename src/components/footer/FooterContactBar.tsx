import type { ReactNode } from "react";
import { getPublicEmail, getPublicPhoneDisplay, getTelHref } from "@/lib/site-contact";

type Labels = {
  emailLabel: string;
  phoneLabel: string;
  hoursLabel: string;
  hoursValue: string;
};

function IconMail() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="currentColor">
      <path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 2v.01L12 13 4 6.01V6h16ZM4 18V8.24l7.38 6.46a1 1 0 0 0 1.24 0L20 8.24V18H4Z" />
    </svg>
  );
}

function IconPhone() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="currentColor">
      <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24 11.36 11.36 0 0 0 3.56.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.36 11.36 0 0 0 .57 3.56 1 1 0 0 1-.25 1.01l-2.2 2.22Z" />
    </svg>
  );
}

function IconClock() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="currentColor">
      <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 11h4v2h-6V7h2v6Z" />
    </svg>
  );
}

function BarItem({
  icon,
  label,
  value,
  href,
  wrap = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  href?: string;
  wrap?: boolean;
}) {
  const valueClass = wrap
    ? "mt-0.5 font-sans text-sm font-semibold leading-snug text-charcoal"
    : "mt-0.5 font-sans text-sm font-semibold text-charcoal sm:text-base";
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-charcoal text-gold">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="font-sans text-[9px] font-bold tracking-[0.18em] text-charcoal/55 uppercase">{label}</p>
        {href ? (
          <a href={href} className={`${valueClass} block truncate hover:underline`}>
            {value}
          </a>
        ) : (
          <p className={wrap ? valueClass : `${valueClass} truncate`}>{value}</p>
        )}
      </div>
    </div>
  );
}

export function FooterContactBar({ labels }: { labels: Labels }) {
  const email = getPublicEmail();
  const phone = getPublicPhoneDisplay();

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="paper-shadow flex flex-col divide-y divide-charcoal/10 rounded-2xl border border-gold/40 bg-gold text-charcoal shadow-[0_16px_48px_-12px_rgba(0,0,0,0.35)] sm:flex-row sm:divide-x sm:divide-y-0">
        <BarItem
          icon={<IconMail />}
          label={labels.emailLabel}
          value={email}
          href={`mailto:${email}`}
        />
        <BarItem icon={<IconPhone />} label={labels.phoneLabel} value={phone} href={getTelHref()} />
        <BarItem icon={<IconClock />} label={labels.hoursLabel} value={labels.hoursValue} wrap />
      </div>
    </div>
  );
}