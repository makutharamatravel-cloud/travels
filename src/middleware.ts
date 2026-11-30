import { VISITOR_LANG_COOKIE, GOOGTRANS_COOKIE } from "@/i18n/config";
import { isNativeLanguage } from "@/lib/i18n/languages";
import { NextResponse, type NextRequest } from "next/server";

/** Strip stale Google Translate cookies on native locales before client JS runs (avoids reload loops). */
export function middleware(request: NextRequest) {
  const visitor = request.cookies.get(VISITOR_LANG_COOKIE)?.value ?? "en";
  const hasGoogTrans = Boolean(request.cookies.get(GOOGTRANS_COOKIE)?.value);

  if (!isNativeLanguage(visitor) || !hasGoogTrans) {
    return NextResponse.next();
  }

  const response = NextResponse.next();
  response.cookies.set(GOOGTRANS_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};