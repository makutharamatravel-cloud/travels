const PRODUCTION_ORIGIN = "https://www.makutharamatravel.com";

/** Canonical public origin. The apex host redirects to www. */
export function siteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (configured && !/localhost|127\.0\.0\.1/.test(configured)) {
    return configured;
  }
  return PRODUCTION_ORIGIN;
}
