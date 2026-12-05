import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { readStartWindow } from "@/lib/booking/time-slots";
import { getOrderById } from "@/lib/booking/get-order";
import { vehicleFromPackageSlug } from "@/lib/car-rental/catalog";
import { getVisitorPricing } from "@/lib/currency/visitor-pricing";
import { getWhatsAppUrl } from "@/lib/site-contact";
import { fill } from "@/lib/strings/fill-template";
import { getPackages } from "@/lib/sheets/packages";

export const instant = false;

type Props = {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ paid?: string; pending?: string }>;
};

function statusLabel(status: string, copy: ReturnType<typeof getDictionary>["confirmationPage"]): string {
  switch (status) {
    case "pending_payment":
      return copy.statusPending;
    case "proof_submitted":
      return copy.statusProof;
    case "paid":
      return copy.statusPaid;
    case "confirmed":
      return copy.statusConfirmed;
    case "assigned":
      return copy.statusAssigned;
    case "completed":
      return copy.statusCompleted;
    case "cancelled":
      return copy.statusCancelled;
    default:
      return status.replace(/_/g, " ");
  }
}

export default async function BookingConfirmationPage({ params, searchParams }: Props) {
  const { orderId } = await params;
  const { paid, pending } = await searchParams;
  const data = await getOrderById(decodeURIComponent(orderId));
  if (!data) notFound();

  const locale = await getLocale();
  const dict = getDictionary(locale);
  const copy = dict.confirmationPage;
  const { order, lines } = data;
  const paidBanner = paid === "1" || order.status === "paid" || order.status === "confirmed";
  const pricing = await getVisitorPricing();
  const packages = await getPackages(locale);
  const nameBySlug = new Map(packages.map((pkg) => [pkg.slug, pkg.name]));
  const start = readStartWindow(order.notes);
  const dateLocale = locale === "id" ? "id-ID" : "en-US";
  const totalLabel = pricing.formatPrice(`$${order.total}`) || order.total;
  const waHref = getWhatsAppUrl(fill(copy.whatsAppText, { orderId: order.orderId }));

  return (
    <SiteShell>
      <section className="px-6 py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-xl">
          <p className="font-sans text-[11px] font-semibold tracking-[0.28em] text-charcoal uppercase">{copy.eyebrow}</p>
          <h1 className="font-display mt-3 text-4xl text-charcoal">{fill(copy.title, { name: order.name })}</h1>
          {paidBanner ? (
            <p className="mt-5 rounded-lg border border-emerald-300 bg-white px-4 py-3 font-sans text-sm leading-relaxed text-charcoal">
              {fill(copy.paid, { email: order.email })}
            </p>
          ) : order.status === "proof_submitted" ? (
            <p className="mt-5 rounded-lg border border-gold bg-white px-4 py-3 font-sans text-sm leading-relaxed text-charcoal">
              {fill(copy.proofWaiting, { email: order.email })}
            </p>
          ) : pending === "1" ? (
            <p className="mt-5 font-sans text-sm leading-relaxed text-charcoal">{fill(copy.pending, { email: order.email })}</p>
          ) : (
            <p className="mt-5 font-sans text-sm leading-relaxed text-charcoal">
              {fill(copy.reserved, { orderId: order.orderId, email: order.email })}
            </p>
          )}

          <dl className="mt-8 divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-300 bg-white font-sans text-sm shadow-sm">
            <DetailRow label={copy.status} value={statusLabel(order.status, copy)} emphasis={statusTone(order.status)} />
            <DetailRow label={copy.transport} value={order.transport === "vip" ? copy.vip : copy.shared} />
            <DetailRow label={copy.pickup} value={order.pickup} />
            {start ? <DetailRow label={copy.startTime} value={start.time} /> : null}
            <DetailRow label={copy.total} value={totalLabel} />
            <div className="px-5 py-4">
              <dt className="text-[11px] font-semibold tracking-[0.16em] text-charcoal uppercase">{copy.tours}</dt>
              <dd className="mt-2 space-y-2">
                {lines.map((line) => {
                  const car = vehicleFromPackageSlug(line.packageSlug);
                  const title =
                    line.packageSlug === "adjust:vip"
                      ? copy.vipLine
                      : (car?.name ?? nameBySlug.get(line.packageSlug) ?? line.packageSlug);
                  const unit = car ? copy.dayUnit : line.packageSlug === "adjust:vip" ? copy.carUnit : copy.guestUnit;
                  const when = formatTourDate(line.tourDate, dateLocale);
                  return (
                    <p key={`${line.packageSlug}-${line.tourDate}`} className="font-medium text-charcoal">
                      {title}
                      <span className="mt-0.5 block font-normal text-charcoal">
                        {when}
                        {start && !car ? ` · ${start.time}` : ""} · {line.qty} {unit}
                      </span>
                    </p>
                  );
                })}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {order.status === "pending_payment" || order.status === "proof_submitted" ? (
              <Link
                href={`/book/pay/${encodeURIComponent(order.orderId)}`}
                className="inline-flex justify-center bg-charcoal px-6 py-3 font-sans text-[11px] font-semibold tracking-[0.16em] text-white uppercase"
              >
                {copy.continuePay}
              </Link>
            ) : null}
            <Link
              href="/"
              className="inline-flex justify-center border border-charcoal bg-white px-6 py-3 font-sans text-[11px] font-semibold tracking-[0.16em] text-charcoal uppercase"
            >
              {copy.home}
            </Link>
            <a
              href={waHref}
              className="inline-flex justify-center border border-charcoal bg-white px-6 py-3 font-sans text-[11px] font-semibold tracking-[0.16em] text-charcoal uppercase"
            >
              {copy.whatsApp}
            </a>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}

function formatTourDate(iso: string, locale: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(`${iso}T12:00:00`));
}

function statusTone(status: string): string {
  if (status === "cancelled") return "bg-red-50 text-red-900 ring-1 ring-red-200";
  if (status === "pending_payment" || status === "proof_submitted") return "bg-gold/20 text-charcoal ring-1 ring-gold";
  return "bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200";
}

function DetailRow({ label, value, emphasis }: { label: string; value: string; emphasis?: string }) {
  return (
    <div className="flex items-start justify-between gap-6 px-5 py-4">
      <dt className="shrink-0 pt-0.5 text-[11px] font-semibold tracking-[0.16em] text-charcoal uppercase">{label}</dt>
      <dd className={`max-w-[18rem] text-right font-medium text-charcoal ${emphasis ? `rounded-full px-2.5 py-0.5 text-xs font-semibold ${emphasis}` : ""}`}>
        {value}
      </dd>
    </div>
  );
}
