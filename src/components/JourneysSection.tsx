import { Journeys } from "@/components/Journeys";
import { getLocale } from "@/i18n/get-locale";
import { getPackages } from "@/lib/sheets/packages";

export async function JourneysSection() {
  const locale = await getLocale();
  const packages = await getPackages(locale);
  return <Journeys packages={packages} />;
}

export function JourneysSectionFallback() {
  return (
    <section className="border-y border-stone-200/80 px-6 py-20 lg:px-8">
      <div className="mx-auto max-w-6xl animate-pulse">
        <div className="mx-auto h-3 w-40 rounded bg-stone-200" />
        <div className="mt-12 grid gap-8 md:grid-cols-2">
          <div className="h-80 rounded border border-stone-200 bg-stone-100/80" />
          <div className="h-80 rounded border border-stone-200 bg-stone-100/80" />
        </div>
      </div>
    </section>
  );
}