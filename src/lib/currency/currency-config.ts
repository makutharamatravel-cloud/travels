import "server-only";

import { cache } from "react";
import {
  type CurrencyDefinition,
  getCurrencyDefinition,
} from "@/lib/currency/currencies";
import {
  SETTINGS_DEFAULT_KEY,
  SETTINGS_ENABLED_KEY,
  SETTINGS_ORDER_KEY,
  serializeCurrencySettings,
} from "@/lib/currency/currency-config-settings";
import { buildFxPerUsd } from "@/lib/currency/currency-fx";
import { getSettingsMap } from "@/lib/sheets/settings";

export {
  SETTINGS_DEFAULT_KEY,
  SETTINGS_ENABLED_KEY,
  SETTINGS_ORDER_KEY,
  serializeCurrencySettings,
};

const FALLBACK_ENABLED = "IDR|USD";

function parsePipeList(raw: string): string[] {
  return raw
    .split("|")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
}

function orderCurrencies(enabled: CurrencyDefinition[], orderCodes: string[]): CurrencyDefinition[] {
  const map = new Map(enabled.map((c) => [c.code, c]));
  const ordered: CurrencyDefinition[] = [];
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

export type CurrencyConfig = {
  defaultCode: string;
  enabled: CurrencyDefinition[];
  usdToIdrRate: number;
  fxPerUsd: Readonly<Record<string, number>>;
};

function buildCurrencyConfig(map: Map<string, string>): CurrencyConfig {
  const enabledRaw = map.get(SETTINGS_ENABLED_KEY) || FALLBACK_ENABLED;
  const orderRaw = map.get(SETTINGS_ORDER_KEY) || enabledRaw;
  const defaultRaw = (map.get(SETTINGS_DEFAULT_KEY) || "IDR").trim().toUpperCase();

  let enabledCodes = parsePipeList(enabledRaw).filter((code) => getCurrencyDefinition(code));
  if (enabledCodes.length === 0) enabledCodes = ["IDR", "USD"];

  const defaultCode = getCurrencyDefinition(defaultRaw)?.code
    ? defaultRaw
    : enabledCodes.includes("IDR")
      ? "IDR"
      : enabledCodes[0]!;

  const enabled = enabledCodes.map((code) => getCurrencyDefinition(code)!).filter(Boolean);
  const orderCodes = parsePipeList(orderRaw);
  const ordered = orderCurrencies(enabled, orderCodes.length > 0 ? orderCodes : enabledCodes);

  const rateRaw = map.get("usd_to_idr_rate");
  const usdToIdrRate = rateRaw ? Number.parseFloat(rateRaw) : 16_000;
  const usdToIdrRateSafe = Number.isFinite(usdToIdrRate) && usdToIdrRate > 0 ? usdToIdrRate : 16_000;

  return {
    defaultCode,
    enabled: ordered,
    usdToIdrRate: usdToIdrRateSafe,
    fxPerUsd: buildFxPerUsd(map),
  };
}

export const getCurrencyConfig = cache(async (): Promise<CurrencyConfig> => {
  try {
    const map = await getSettingsMap();
    return buildCurrencyConfig(map);
  } catch {
    return buildCurrencyConfig(new Map());
  }
});