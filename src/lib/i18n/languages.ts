import { LANGUAGE_CATALOG_DATA } from "@/lib/i18n/language-catalog";
import type { LanguageDefinition, LanguageKind } from "@/lib/i18n/language-types";

export type { LanguageDefinition, LanguageKind };

/** Master catalog — admin enables a subset via Sheet settings (Google Translate languages). */
export const LANGUAGE_CATALOG: readonly LanguageDefinition[] = LANGUAGE_CATALOG_DATA;

const byCode = new Map(LANGUAGE_CATALOG.map((l) => [l.code, l]));

export function getLanguageDefinition(code: string): LanguageDefinition | undefined {
  return byCode.get(code);
}

export function isNativeLanguage(code: string): boolean {
  return getLanguageDefinition(code)?.kind === "native";
}

export function googleTranslateTarget(code: string): string | null {
  const def = getLanguageDefinition(code);
  if (!def || def.kind !== "translate") return null;
  return def.googleCode;
}

export function contentLocaleForVisitor(visitorLang: string): "en" | "id" {
  return visitorLang === "id" ? "id" : "en";
}