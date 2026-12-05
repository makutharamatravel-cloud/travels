import { Suspense } from "react";
import { InspirationHub } from "@/components/inspiration/InspirationHub";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getInspirationPageCopy } from "@/lib/sheets/inspiration";

export const instant = false;

export async function generateMetadata() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const p = dict.inspirationPage;
  return {
    title: `${p.title} | ${dict.site.name}`,
    description: p.intro,
  };
}

function InspirationFallback() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-24 text-center font-sans text-sm text-charcoal/50">
      Loading inspiration…
    </div>
  );
}

export default async function InspirationPage() {
  const locale = await getLocale();
  const page = await getInspirationPageCopy(locale);

  return (
    <SiteShell>
      <Suspense fallback={<InspirationFallback />}>
        <InspirationHub copy={page} />
      </Suspense>
    </SiteShell>
  );
}