import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ManualPayment } from "@/components/ManualPayment";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getOrderById } from "@/lib/booking/get-order";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import { getVisitorPricing } from "@/lib/currency/visitor-pricing";
import { fill } from "@/lib/strings/fill-template";
import { emailStoredPaymentProofOnce } from "@/lib/mail/messages";
import { getWhatsAppUrl } from "@/lib/site-contact";
import { getNumberSetting, getSetting } from "@/lib/sheets/settings";

export const instant = false;

type Props = { params: Promise<{ orderId: string }> };

export async function generateMetadata() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return { title: `${dict.paymentPage.title} | ${dict.site.name}` };
}

export default async function PayOrderPage({ params }: Props) {
  const { orderId } = await params;
  const record = await getOrderById(decodeURIComponent(orderId));
  if (!record) notFound();

  const locale = await getLocale();
  const dict = getDictionary(locale);
  const pay = dict.paymentPage;

  if (["paid", "confirmed", "assigned", "completed"].includes(record.order.status)) {
    redirect(`/book/confirmation/${encodeURIComponent(record.order.orderId)}?paid=1`);
  }

  if (record.order.status === "cancelled") {
    return (
      <SiteShell>
        <section className="mx-auto max-w-lg px-6 py-20 text-center">
          <h1 className="font-display text-2xl">{pay.cancelledTitle}</h1>
          <Link href="/journeys" className="mt-6 inline-block underline">
            {pay.cancelledLink}
          </Link>
        </section>
      </SiteShell>
    );
  }

  const total = Number.parseFloat(record.order.total) || 0;
  const pricing = await getVisitorPricing();
  const totalLabel = pricing.formatPrice(`$${record.order.total}`) || `$${total}`;
  const rate = await getNumberSetting("usd_to_idr_rate", 16000);
  const idrTotalLabel = formatMoneyLocalized(Math.round(total * rate), "IDR");
  const bank = (await getSetting("payment_bank", process.env.PAYMENT_BANK ?? "")).trim();
  const accountName = (
    (await getSetting("payment_account_name", process.env.PAYMENT_ACCOUNT_NAME ?? "")).trim() ||
    process.env.PAYMENT_ACCOUNT_NAME ||
    "Makutharama"
  ).trim();
  const accountNumber = (
    (await getSetting("payment_number", process.env.PAYMENT_NUMBER ?? "")).trim() ||
    process.env.PAYMENT_NUMBER ||
    ""
  ).trim();
  const proofUrl = record.order.paymentRef.startsWith("/payment-proofs/") ? record.order.paymentRef : "";
  if (proofUrl) {
    await emailStoredPaymentProofOnce({
      locale,
      guestEmail: record.order.email,
      guestName: record.order.name,
      orderId: record.order.orderId,
      amountLabel: idrTotalLabel,
      pickup: record.order.pickup,
      proofUrl,
    });
  }

  return (
    <SiteShell>
      <section className="laora-tour-detail px-6 py-14 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-xl">
          <p className="font-sans text-[11px] tracking-[0.35em] text-gold uppercase">{pay.eyebrow}</p>
          <h1 className="font-display mt-3 text-4xl text-charcoal sm:text-[2.6rem]">{pay.title}</h1>
          <p className="mt-3 max-w-md font-sans text-sm leading-relaxed text-charcoal/60">
            {fill(pay.orderLine, { orderId: record.order.orderId, total: totalLabel })}
          </p>
          <div className="mt-8">
            <ManualPayment
              orderId={record.order.orderId}
              guestName={record.order.name}
              totalLabel={totalLabel}
              idrTotalLabel={idrTotalLabel}
              bank={bank}
              accountName={accountName}
              accountNumber={accountNumber}
              proofUrl={proofUrl}
              whatsappBase={getWhatsAppUrl()}
              labels={pay}
            />
          </div>
          <Link
            href={`/book/confirmation/${encodeURIComponent(record.order.orderId)}`}
            className="mt-8 block text-center font-sans text-xs text-charcoal/55 underline decoration-gold/40 underline-offset-2 hover:text-charcoal"
          >
            {pay.skipPayLater}
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
