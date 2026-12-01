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
      <section className="px-6 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-xl">
          <p className="font-sans text-[11px] tracking-[0.35em] text-gold uppercase">{copy.eyebrow}</p>
          <h1 className="font-display mt-3 text-4xl text-charcoal">{fill(copy.title, { name: order.name })}</h1>
          {paidBanner ? (
            <p className="mt-4 rounded border border-gold/40 bg-gold/10 px-4 py-3 font-sans text-sm text-charcoal">
              {fill(copy.paid, { email: order.email })}
            </p>
          ) : order.status === "proof_submitted" ? (
            <p className="mt-4 rounded border border-gold/40 bg-gold/10 px-4 py-3 font-sans text-sm text-charcoal">
              {fill(copy.proofWaiting, { email: order.email })}
            </p>
          ) : pending === "1" ? (
            <p className="mt-4 font-sans text-sm text-charcoal/70">{fill(copy.pending, { email: order.email })}</p>
          ) : (
            <p className="mt-4 font-sans text-sm leading-relaxed text-charcoal/70">
              {fill(copy.reserved, { orderId: order.orderId, email: order.email })}
            </p>
          )}

          <dl className="mt-10 space-y-4 border border-stone-200 bg-parchment p-6 font-sans text-sm">
            <DetailRow label={copy.status} value={statusLabel(order.status, copy)} />
            <DetailRow
              label={copy.transport}
              value={order.transport === "vip" ? copy.vip : copy.shared}
            />
            <DetailRow label={copy.pickup} value={order.pickup} />
            {start ? <DetailRow label={copy.startTime} value={start.time} /> : null}
            <DetailRow label={copy.total} value={totalLabel} />
            <div>
              <dt className="text-[10px] tracking-[0.2em] text-charcoal/50 uppercase">{copy.tours}</dt>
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
                    <p key={`${line.packageSlug}-${line.tourDate}`}>
                      {title} · {when}
                      {start && !car ? ` · ${start.time}` : ""} · {line.qty} {unit}
                    </p>
                  );
                })}
              </dd>
            </div>
          </dl>

          <div className="mt-10 flex flex-wrap gap-3">
            {order.status === "pending_payment" || order.status === "proof_submitted" ? (
              <Link
                href={`/book/pay/${encodeURIComponent(order.orderId)}`}
                className="inline-block bg-charcoal px-6 py-3 font-sans text-[10px] font-semibold tracking-[0.2em] text-parchment uppercase"
              >
                {copy.continuePay}
              </Link>
            ) : null}
            <Link
              href="/"
              className="inline-block bg-charcoal px-6 py-3 font-sans text-[10px] font-semibold tracking-[0.2em] text-parchment uppercase"
            >
              {copy.home}
            </Link>
            <a
              href={waHref}
              className="inline-block border border-charcoal px-6 py-3 font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal uppercase"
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

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-stone-200 pb-3">
      <dt className="text-[10px] tracking-[0.2em] text-charcoal/50 uppercase">{label}</dt>
      <dd className="text-right text-charcoal">{value}</dd>
    </div>
  );
}
