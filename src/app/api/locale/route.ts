import { getLanguageConfig } from "@/lib/i18n/language-config";
import { contentLocaleForVisitor, googleTranslateTarget, isNativeLanguage } from "@/lib/i18n/languages";
import { GOOGTRANS_COOKIE, LOCALE_COOKIE, VISITOR_LANG_COOKIE, type Locale } from "@/i18n/config";
import { NextResponse } from "next/server";

export async function GET() {
  const config = await getLanguageConfig();
  return NextResponse.json({
    defaultCode: config.defaultCode,
    enabled: config.enabled.map((l) => ({
      code: l.code,
      nativeLabel: l.nativeLabel,
      flag: l.flag,
      kind: l.kind,
    })),
  });
}

export async function POST(request: Request) {
  const config = await getLanguageConfig();
  const body = (await request.json()) as { locale?: string };
  const next = body.locale?.trim().toLowerCase();
  if (!next || !config.enabled.some((l) => l.code === next)) {
    return NextResponse.json({ ok: false, error: "Invalid or disabled language" }, { status: 400 });
  }

  const contentLocale: Locale = contentLocaleForVisitor(next);
  const res = NextResponse.json({
    ok: true,
    locale: next,
    contentLocale,
  });

  const maxAge = 60 * 60 * 24 * 365;
  res.cookies.set(VISITOR_LANG_COOKIE, next, { path: "/", maxAge, sameSite: "lax" });
  res.cookies.set(LOCALE_COOKIE, contentLocale, { path: "/", maxAge, sameSite: "lax" });

  if (isNativeLanguage(next)) {
    res.cookies.set(GOOGTRANS_COOKIE, "", { path: "/", maxAge: 0 });
  } else {
    const target = googleTranslateTarget(next);
    const source = contentLocaleForVisitor(next) === "id" ? "id" : "en";
    if (target) {
      res.cookies.set(GOOGTRANS_COOKIE, `/${source}/${target}`, { path: "/", maxAge, sameSite: "lax" });
    }
  }

  return res;
}