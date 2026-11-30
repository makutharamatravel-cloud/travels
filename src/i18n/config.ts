/** Locales with full in-app dictionaries (SSR). */
export const locales = ["en", "id"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
/** @deprecated use VISITOR_LANG_COOKIE — kept for migration */
export const LOCALE_COOKIE = "locale";
export const VISITOR_LANG_COOKIE = "visitor_lang";
/** Google Translate session cookie (managed client-side). */
export const GOOGTRANS_COOKIE = "googtrans";