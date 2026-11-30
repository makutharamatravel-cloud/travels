import { getCurrencyConfig } from "@/lib/currency/currency-config";
import { VISITOR_CURRENCY_COOKIE } from "@/lib/currency/config";
import { getCurrencyDefinition } from "@/lib/currency/currencies";
import { NextResponse } from "next/server";

export async function GET() {
  const config = await getCurrencyConfig();
  return NextResponse.json({
    defaultCode: config.defaultCode,
    enabled: config.enabled.map((c) => ({
      code: c.code,
      symbol: c.symbol,
      label: c.label,
    })),
    usdToIdrRate: config.usdToIdrRate,
  });
}

export async function POST(request: Request) {
  const config = await getCurrencyConfig();
  const body = (await request.json()) as { currency?: string };
  const next = body.currency?.trim().toUpperCase();
  if (!next || !getCurrencyDefinition(next)) {
    return NextResponse.json({ ok: false, error: "Invalid currency" }, { status: 400 });
  }
  if (!config.enabled.some((c) => c.code === next)) {
    return NextResponse.json({ ok: false, error: "Currency disabled" }, { status: 400 });
  }

  const res = NextResponse.json({ ok: true, currency: next });
  const maxAge = 60 * 60 * 24 * 365;
  res.cookies.set(VISITOR_CURRENCY_COOKIE, next, { path: "/", maxAge, sameSite: "lax" });
  return res;
}