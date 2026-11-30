import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { PaymentCheckout } from "@/components/PaymentCheckout";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getOrderById } from "@/lib/booking/get-order";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import { createSnapToken, paymentMode } from "@/lib/payment/midtrans";
import { getNumberSetting } from "@/lib/sheets/settings";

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
          <h1 className="font-display text-2xl">Order cancelled</h1>
          <Link href="/journeys" className="mt-6 inline-block underline">
            Start a new booking
          </Link>
        </section>
      </SiteShell>
    );
  }

  const mode = paymentMode();
  const total = Number.parseFloat(record.order.total) || 0;
  const totalLabel = `$${total}`;
  const rate = await getNumberSetting("usd_to_idr_rate", 16000);
  const idrTotalLabel = formatMoneyLocalized(Math.round(total * rate), "IDR");

  let snapToken: string | undefined;
  const clientKey = process.env.MIDTRANS_CLIENT_KEY;

  if (mode === "midtrans") {
    snapToken =
      (await createSnapToken(
        {
          orderId: record.order.orderId,
          total,
          currency: "USD",
          lines: record.lines.map((l) => ({
            packageSlug: l.packageSlug,
            title: l.packageSlug,
            tourDate: l.tourDate,
            qty: Number.parseInt(l.qty, 10) || 1,
            subtotal: Number.parseFloat(l.subtotal) || 0,
          })),
        },
        {
          name: record.order.name,
          email: record.order.email,
          phone: record.order.phone,
        },
      )) ?? undefined;
  }

  const isSandbox = process.env.MIDTRANS_IS_PRODUCTION !== "true";

  return (
    <SiteShell>
      <section className="laora-tour-detail px-6 py-14 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-lg">
          <PaymentCheckout
            orderId={record.order.orderId}
            totalLabel={totalLabel}
            idrTotalLabel={idrTotalLabel}
            mode={mode}
            snapToken={snapToken}
            clientKey={clientKey}
            isSandbox={isSandbox}
            labels={pay}
          />
          <Link
            href={`/book/confirmation/${encodeURIComponent(record.order.orderId)}`}
            className="mt-6 block text-center font-sans text-xs text-charcoal/55 underline decoration-gold/40 underline-offset-2 hover:text-charcoal"
          >
            {pay.skipPayLater}
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}