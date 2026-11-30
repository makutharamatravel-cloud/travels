import type { Locale } from "@/i18n/config";
import { en, type Dictionary } from "@/i18n/messages/en";
import { id } from "@/i18n/messages/id";

export function getDictionary(locale: Locale): Dictionary {
  return locale === "id" ? (id as unknown as Dictionary) : en;
}