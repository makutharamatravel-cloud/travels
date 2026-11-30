import { GoogleTranslateBoot } from "@/components/GoogleTranslateBoot";
import { GoogleTranslatePrefetch } from "@/components/GoogleTranslatePrefetch";
import { HtmlLangSync } from "@/components/i18n/HtmlLangSync";
import { HashScrollOnLoad } from "@/components/nav/HashScrollOnLoad";
import { getLocale, getVisitorLanguage } from "@/i18n/get-locale";
import { getLanguageConfig } from "@/lib/i18n/language-config";
import { contentLocaleForVisitor, isNativeLanguage } from "@/lib/i18n/languages";

/** Cookie + language config — must render inside `<Suspense>` in root layout. */
export async function VisitorRuntimeBoot() {
  const visitorLang = await getVisitorLanguage();
  const contentLocale = await getLocale();
  const langConfig = await getLanguageConfig();
  const htmlLang = contentLocaleForVisitor(visitorLang);
  const prefetchTranslate =
    langConfig.googleIncludedCsv.length > 0 && isNativeLanguage(visitorLang);

  return (
    <>
      <HtmlLangSync lang={htmlLang} />
      <HashScrollOnLoad />
      <GoogleTranslatePrefetch enabled={prefetchTranslate} />
      <GoogleTranslateBoot
        visitorLang={visitorLang}
        googleIncludedCsv={langConfig.googleIncludedCsv}
        contentBase={contentLocale}
      />
    </>
  );
}