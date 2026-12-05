import { getPriceAdjustments } from "@/lib/pricing/adjustments";
import { getTourQuote, roundVisitorMoney } from "@/lib/pricing/get-tour-quote";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import { getPackageBySlug } from "@/lib/sheets/packages";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const packageSlug = searchParams.get("packageSlug")?.trim() ?? "";
  const adults = Number.parseInt(searchParams.get("adults") ?? "1", 10);
  const children = Number.parseInt(searchParams.get("children") ?? "0", 10);

  if (!packageSlug) {
    return Response.json({ ok: false, error: "packageSlug required" }, { status: 400 });
  }
  if (!Number.isFinite(adults) || adults < 1 || adults > 30) {
    return Response.json({ ok: false, error: "adults must be 1–30" }, { status: 400 });
  }
  if (!Number.isFinite(children) || children < 0 || children > 30) {
    return Response.json({ ok: false, error: "children must be 0–30" }, { status: 400 });
  }

  try {
    const [pkg, adjustments] = await Promise.all([
      getPackageBySlug(packageSlug),
      getPriceAdjustments(),
    ]);
    if (!pkg) {
      return Response.json({ ok: false, error: "Unknown package" }, { status: 404 });
    }

    const quote = await getTourQuote({
      packageSlug,
      adults,
      children,
      legacyPriceDisplay: pkg.price,
      childPricePercent: adjustments.childPricePercent,
    });

    const adultUnit = roundVisitorMoney(quote.adultUnit);
    const childUnit = roundVisitorMoney(quote.childUnit);
    const guestTotal = roundVisitorMoney(quote.guestTotal);
    const soloAdultUnit = quote.soloAdultUnit != null ? roundVisitorMoney(quote.soloAdultUnit) : null;

    return Response.json({
      ok: true,
      currency: quote.currency,
      usesTiers: quote.usesTiers,
      adultTier: quote.adultTier,
      tierLabel: quote.tierLabel,
      savingsPercent: quote.savingsPercent,
      adultUnit,
      childUnit,
      guestTotal,
      guestTotalUsd: quote.guestTotalUsd,
      soloAdultUnit,
      adultUnitLabel: adultUnit > 0 ? formatMoneyLocalized(adultUnit, quote.currency) : null,
      childUnitLabel: childUnit > 0 ? formatMoneyLocalized(childUnit, quote.currency) : null,
      guestTotalLabel: guestTotal > 0 ? formatMoneyLocalized(guestTotal, quote.currency) : null,
      soloAdultUnitLabel:
        soloAdultUnit != null && soloAdultUnit > 0
          ? formatMoneyLocalized(soloAdultUnit, quote.currency)
          : null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Quote failed";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}