import { cookies } from "next/headers";
import { contentLocaleForVisitor } from "@/lib/i18n/languages";
import { getLanguageConfig } from "@/lib/i18n/language-config";
import {
  LOCALE_COOKIE,
  VISITOR_LANG_COOKIE,
  defaultLocale,
  type Locale,
} from "@/i18n/config";

export async function getVisitorLanguage(): Promise<string> {
  const config = await getLanguageConfig();
  const store = await cookies();
  const raw =
    store.get(VISITOR_LANG_COOKIE)?.value ??
    store.get(LOCALE_COOKIE)?.value ??
    config.defaultCode;

  if (raw && config.enabled.some((l) => l.code === raw)) return raw;
  return config.enabled.some((l) => l.code === config.defaultCode)
    ? config.defaultCode
    : config.enabled[0]?.code ?? defaultLocale;
}

export async function getLocale(): Promise<Locale> {
  const visitor = await getVisitorLanguage();
  const content = contentLocaleForVisitor(visitor);
  return content === "id" ? "id" : "en";
}