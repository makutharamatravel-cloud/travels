import { cookies } from "next/headers";
import { VISITOR_CURRENCY_COOKIE } from "@/lib/currency/config";
import { getCurrencyConfig } from "@/lib/currency/currency-config";

export async function getVisitorCurrency(): Promise<string> {
  const config = await getCurrencyConfig();
  const store = await cookies();
  const raw = store.get(VISITOR_CURRENCY_COOKIE)?.value?.trim().toUpperCase();
  if (raw && config.enabled.some((c) => c.code === raw)) return raw;
  return config.defaultCode;
}