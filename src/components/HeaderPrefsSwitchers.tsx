"use client";

import { CurrencySwitcher } from "@/components/CurrencySwitcher";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import type { CurrencyDefinition } from "@/lib/currency/currencies";
import type { LanguageDefinition } from "@/lib/i18n/languages";

type Tone = "header" | "overlay";

type Props = {
  tone?: Tone;
  compact?: boolean;
  /** Tighter header on small phones — currency moves to the menu. */
  mobile?: boolean;
  visitorLang: string;
  enabledLanguages: readonly LanguageDefinition[];
  defaultLangCode: string;
  localeLabel: string;
  visitorCurrency: string;
  enabledCurrencies: readonly CurrencyDefinition[];
  defaultCurrencyCode: string;
  currencyLabel: string;
};

export function HeaderPrefsSwitchers({
  tone = "header",
  compact = false,
  mobile = false,
  visitorLang,
  enabledLanguages,
  defaultLangCode,
  localeLabel,
  visitorCurrency,
  enabledCurrencies,
  defaultCurrencyCode,
  currencyLabel,
}: Props) {
  return (
    <div className={`flex shrink-0 items-center ${compact ? "gap-1.5" : "gap-2"}`}>
      <LocaleSwitcher
        tone={tone}
        compact={compact}
        visitorLang={visitorLang}
        enabled={enabledLanguages}
        defaultCode={defaultLangCode}
        ariaLabel={localeLabel}
      />
      <div className={mobile ? "hidden min-[420px]:block" : undefined}>
        <CurrencySwitcher
          tone={tone}
          compact={compact}
          visitorCurrency={visitorCurrency}
          enabled={enabledCurrencies}
          defaultCode={defaultCurrencyCode}
          ariaLabel={currencyLabel}
        />
      </div>
    </div>
  );
}