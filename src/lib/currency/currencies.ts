export type { CurrencyDefinition } from "@/lib/currency/currency-catalog";
export { CURRENCY_CATALOG } from "@/lib/currency/currency-catalog";

import { CURRENCY_CATALOG, type CurrencyDefinition } from "@/lib/currency/currency-catalog";

const byCode = new Map(CURRENCY_CATALOG.map((c) => [c.code, c]));

export function getCurrencyDefinition(code: string): CurrencyDefinition | undefined {
  return byCode.get(code.toUpperCase());
}