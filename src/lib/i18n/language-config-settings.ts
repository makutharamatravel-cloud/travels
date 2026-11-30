import { defaultLocale } from "@/i18n/config";
import { getLanguageDefinition } from "@/lib/i18n/languages";

export const SETTINGS_ENABLED_KEY = "locales_enabled";
export const SETTINGS_ORDER_KEY = "locales_order";
export const SETTINGS_DEFAULT_KEY = "locale_default";

export function serializeLanguageSettings(input: {
  defaultCode: string;
  enabledCodes: string[];
  orderCodes: string[];
}): Record<string, string> {
  const validated = input.enabledCodes.filter((c) => getLanguageDefinition(c));
  if (validated.length === 0) {
    throw new Error("At least one language must stay enabled.");
  }
  const defaultCode = validated.includes(input.defaultCode) ? input.defaultCode : validated[0]!;
  const order = input.orderCodes.filter((c) => validated.includes(c));
  const missing = validated.filter((c) => !order.includes(c));
  const orderFinal = [...order, ...missing];

  return {
    [SETTINGS_DEFAULT_KEY]: defaultCode,
    [SETTINGS_ENABLED_KEY]: validated.join("|"),
    [SETTINGS_ORDER_KEY]: orderFinal.join("|"),
  };
}

export { defaultLocale };