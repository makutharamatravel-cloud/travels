import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { HeaderClient } from "@/components/HeaderClient";
import { HeaderNav } from "@/components/nav/HeaderNav";
import { HeaderPrefsSwitchers } from "@/components/HeaderPrefsSwitchers";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale, getVisitorLanguage } from "@/i18n/get-locale";
import { getVisitorCurrency } from "@/lib/currency/get-currency";
import { getCurrencyConfig } from "@/lib/currency/currency-config";
import { getLanguageConfig } from "@/lib/i18n/language-config";

type HeaderVariant = "default" | "cinema";

type PrefsProps = {
  mobile?: boolean;
  visitorLang: string;
  visitorCurrency: string;
  enabledLanguages: Awaited<ReturnType<typeof getLanguageConfig>>["enabled"];
  defaultLangCode: string;
  localeLabel: string;
  enabledCurrencies: Awaited<ReturnType<typeof getCurrencyConfig>>["enabled"];
  defaultCurrencyCode: string;
  currencyLabel: string;
  tone: "header" | "overlay";
};

function HeaderPrefsBar({ mobile: _mobile, ...props }: PrefsProps) {
  return (
    <HeaderPrefsSwitchers
      tone={props.tone}
      compact
      visitorLang={props.visitorLang}
      visitorCurrency={props.visitorCurrency}
      enabledLanguages={props.enabledLanguages}
      defaultLangCode={props.defaultLangCode}
      localeLabel={props.localeLabel}
      enabledCurrencies={props.enabledCurrencies}
      defaultCurrencyCode={props.defaultCurrencyCode}
      currencyLabel={props.currencyLabel}
    />
  );
}

export async function Header({ variant = "default" }: { variant?: HeaderVariant }) {
  const cinema = variant === "cinema";
  const locale = await getLocale();
  const visitorLang = await getVisitorLanguage();
  const visitorCurrency = await getVisitorCurrency();
  const langConfig = await getLanguageConfig();
  const currencyConfig = await getCurrencyConfig();
  const dict = getDictionary(locale);
  const { site } = dict;

  const prefsProps: PrefsProps = {
    visitorLang,
    visitorCurrency,
    enabledLanguages: langConfig.enabled,
    defaultLangCode: langConfig.defaultCode,
    localeLabel: site.localeLabel,
    enabledCurrencies: currencyConfig.enabled,
    defaultCurrencyCode: currencyConfig.defaultCode,
    currencyLabel: site.currencyLabel,
    tone: cinema ? "overlay" : "header",
  };

  return (
    <header
      data-site-header
      data-header-tone={variant}
      className={
        cinema
          ? "sticky top-0 z-[60] w-full border-b border-parchment/10 bg-charcoal/78 shadow-[0_8px_32px_rgba(0,0,0,0.22)] backdrop-blur-md supports-[backdrop-filter]:bg-charcoal/65"
          : "sticky top-0 z-[60] w-full border-b border-stone-200/80 bg-parchment/95 shadow-[0_1px_0_rgba(44,40,36,0.06)] backdrop-blur-md supports-[backdrop-filter]:bg-parchment/90"
      }
    >
      <div
        className={`mx-auto h-px max-w-6xl laora-shimmer-line ${cinema ? "opacity-40" : "opacity-60"}`}
        aria-hidden
      />
      <div
        className={`relative mx-auto w-full max-w-6xl px-3 sm:px-6 lg:px-8 ${cinema ? "py-2.5 lg:py-3" : "py-3.5 lg:py-4"}`}
      >
        <div className="flex min-w-0 items-center justify-between gap-1.5 sm:gap-4">
          <Link
            href="/"
            className={`flex min-w-0 max-w-[42%] shrink items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:max-w-none sm:gap-2.5 ${
              cinema ? "focus-visible:outline-parchment/60" : "focus-visible:outline-charcoal/40"
            }`}
          >
            <BrandLogo
              variant="mark"
              priority
              className={`h-9 w-9 shrink-0 sm:h-10 sm:w-10 ${cinema ? "laora-hero-logo-halo" : ""}`}
            />
            <span
              className={`min-w-0 font-display text-sm font-semibold tracking-[0.22em] uppercase sm:tracking-[0.28em] lg:tracking-[0.35em] ${
                cinema ? "text-parchment laora-hero-text-shadow" : "text-charcoal"
              }`}
            >
              <span className="hidden truncate sm:block">{site.name}</span>
              <span
                className={`mt-0.5 hidden font-sans text-[9px] font-normal tracking-[0.2em] sm:block ${
                  cinema ? "text-parchment/72" : "text-charcoal/50"
                }`}
              >
                {site.tagline}
              </span>
            </span>
          </Link>

          <div className="flex min-w-0 shrink-0 items-center justify-end sm:gap-2">
            <HeaderClient
              variant={variant}
              nav={site.nav}
              ctaNav={site.ctaNav}
              ctaNavShort={dict.headerUi.ctaShort}
              searchLabels={dict.tourSearch}
              menuLabel={dict.headerUi.menu}
              searchToggle={dict.headerUi.search}
              searchClose={dict.headerUi.searchClose}
              searchPlaceholder={dict.headerUi.searchPlaceholder}
              searchAdvanced={dict.headerUi.searchAdvanced}
              browseJourneys={dict.headerUi.browseJourneys}
              mobilePrefsSlot={<HeaderPrefsBar {...prefsProps} mobile />}
              utilitiesSlot={<HeaderPrefsBar {...prefsProps} />}
            />
            <span
              className={`hidden h-7 w-px lg:block ${cinema ? "bg-white/20" : "bg-stone-300/90"}`}
              aria-hidden
            />
            <div className="hidden lg:flex">
              <HeaderPrefsBar {...prefsProps} />
            </div>
            <Link
              href="/journeys"
              className={
                cinema
                  ? "hidden border border-gold/80 bg-gold px-3 py-2 font-sans text-[10px] font-semibold tracking-[0.14em] text-charcoal uppercase shadow-sm transition-opacity hover:opacity-90 lg:inline-block xl:tracking-[0.18em]"
                  : "hidden border border-charcoal bg-charcoal px-3 py-2 font-sans text-[10px] font-semibold tracking-[0.14em] text-parchment uppercase transition-opacity hover:opacity-90 lg:inline-block xl:tracking-[0.18em]"
              }
            >
              <span className="xl:hidden">{dict.headerUi.ctaShort}</span>
              <span className="hidden xl:inline">{site.ctaNav}</span>
            </Link>
          </div>
        </div>
      </div>
      <nav
        className={
          cinema
            ? "hidden lg:block"
            : "hidden border-t border-stone-200/75 bg-parchment/90 lg:block"
        }
        aria-label="Main"
      >
        <div
          className={
            cinema
              ? "mx-auto flex max-w-6xl justify-center gap-6 px-8 py-1.5 xl:gap-9"
              : "mx-auto flex max-w-6xl justify-center gap-6 px-8 py-2.5 xl:gap-9"
          }
        >
          {cinema ? (
            <HeaderNav nav={site.nav} variant="bar" tone="light" />
          ) : (
            <HeaderNav nav={site.nav} variant="bar" />
          )}
        </div>
      </nav>
    </header>
  );
}