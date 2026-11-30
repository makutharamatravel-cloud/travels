import "server-only";

import { cache } from "react";
import {
  LANGUAGE_CATALOG,
  type LanguageDefinition,
  getLanguageDefinition,
} from "@/lib/i18n/languages";
import { defaultLocale } from "@/i18n/config";
import {
  SETTINGS_DEFAULT_KEY,
  SETTINGS_ENABLED_KEY,
  SETTINGS_ORDER_KEY,
  serializeLanguageSettings,
} from "@/lib/i18n/language-config-settings";
import { getSettingsMap } from "@/lib/sheets/settings";

export {
  SETTINGS_DEFAULT_KEY,
  SETTINGS_ENABLED_KEY,
  SETTINGS_ORDER_KEY,
  serializeLanguageSettings,
};

const FALLBACK_ENABLED = "en|id";

function parsePipeList(raw: string): string[] {
  return raw
    .split("|")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

function orderLanguages(enabled: LanguageDefinition[], orderCodes: string[]): LanguageDefinition[] {
  const map = new Map(enabled.map((l) => [l.code, l]));
  const ordered: LanguageDefinition[] = [];
  for (const code of orderCodes) {
    const item = map.get(code);
    if (item) {
      ordered.push(item);
      map.delete(code);
    }
  }
  for (const rest of map.values()) ordered.push(rest);
  return ordered;
}

export type LanguageConfig = {
  defaultCode: string;
  enabled: LanguageDefinition[];
  googleIncludedCsv: string;
};

function buildLanguageConfig(map: Map<string, string>): LanguageConfig {
  const enabledRaw = map.get(SETTINGS_ENABLED_KEY) || FALLBACK_ENABLED;
  const orderRaw = map.get(SETTINGS_ORDER_KEY) || enabledRaw;
  const defaultRaw = (map.get(SETTINGS_DEFAULT_KEY) || defaultLocale).trim().toLowerCase();

  let enabledCodes = parsePipeList(enabledRaw).filter((code) => getLanguageDefinition(code));
  if (enabledCodes.length === 0) enabledCodes = ["en", "id"];

  const defaultCode = getLanguageDefinition(defaultRaw)?.code
    ? defaultRaw
    : enabledCodes.includes(defaultLocale)
      ? defaultLocale
      : enabledCodes[0]!;

  const enabled = enabledCodes.map((code) => getLanguageDefinition(code)!).filter(Boolean);
  const orderCodes = parsePipeList(orderRaw);
  const ordered = orderLanguages(enabled, orderCodes.length > 0 ? orderCodes : enabledCodes);

  const googleCodes = LANGUAGE_CATALOG.filter(
    (l) => l.kind === "translate" && enabled.some((e) => e.code === l.code),
  ).map((l) => l.googleCode);
  const googleIncludedCsv = [...new Set(googleCodes)].join(",");

  return { defaultCode, enabled: ordered, googleIncludedCsv };
}

/** Per-request dedupe (React cache). Sheet reads use `connection()` — not inside `unstable_cache`. */
export const getLanguageConfig = cache(async (): Promise<LanguageConfig> => {
  try {
    const map = await getSettingsMap();
    return buildLanguageConfig(map);
  } catch {
    return buildLanguageConfig(new Map());
  }
});