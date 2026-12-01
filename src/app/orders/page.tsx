import { OrdersLookup } from "@/components/OrdersLookup";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getVisitorPricing } from "@/lib/currency/visitor-pricing";

export const instant = false;

export async function generateMetadata() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return { title: `${dict.ordersPage.title} | ${dict.site.name}` };
}

export default async function OrdersPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const copy = dict.ordersPage;
  const status = dict.confirmationPage;
  const pricing = await getVisitorPricing();
  const labels = {
    email: copy.email,
    phone: copy.phone,
    orderCode: copy.orderCode,
    orderCodePlaceholder: copy.orderCodePlaceholder,
    lookupHint: copy.lookupHint,
    lookup: copy.lookup,
    looking: copy.looking,
    none: copy.none,
    foundHeading: copy.foundHeading,
    pay: copy.pay,
    view: copy.view,
    error: copy.error,
    needIdentifier: copy.needIdentifier,
    dividerOr: copy.dividerOr,
    statusPending: status.statusPending,
    statusProof: status.statusProof,
    statusPaid: status.statusPaid,
    statusConfirmed: status.statusConfirmed,
    statusAssigned: status.statusAssigned,
    statusCompleted: status.statusCompleted,
    statusCancelled: status.statusCancelled,
  };

  return (
    <SiteShell>
      <section className="px-6 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-xl">
          <p className="font-sans text-[11px] tracking-[0.35em] text-gold uppercase">{copy.eyebrow}</p>
          <h1 className="font-display mt-3 text-4xl text-charcoal">{copy.title}</h1>
          <p className="mt-4 font-sans text-sm leading-relaxed text-charcoal/70">{copy.intro}</p>
          <OrdersLookup
            labels={labels}
            currency={pricing.currency}
            perUsd={pricing.unitInVisitorCurrency("1")}
          />
        </div>
      </section>
    </SiteShell>
  );
}