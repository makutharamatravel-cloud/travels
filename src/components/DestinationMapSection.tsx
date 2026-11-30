import { JavaDestinationMap } from "@/components/destinations/JavaDestinationMap";
import { SectionIntro } from "@/components/layout/SectionIntro";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getHomeDestinations } from "@/lib/sheets/destinations";

export async function DestinationMapSection() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const { destinationCarousel } = dict;
  const destinations = await getHomeDestinations(locale);

  return (
    <section
      id="destinations"
      className="scroll-mt-[var(--site-header-offset)] border-t border-stone-200/80 bg-gradient-to-b from-parchment to-stone-100/40 px-6 py-16 lg:px-8 lg:py-20"
    >
      <div className="mx-auto max-w-[min(100%,88rem)]">
        <SectionIntro
          align="center"
          bordered={false}
          eyebrow={destinationCarousel.eyebrow}
          title={destinationCarousel.title}
          subtitle={destinationCarousel.mapSubtitle}
        />

        <JavaDestinationMap
          destinations={destinations}
          labels={{
            soonLabel: destinationCarousel.soonLabel,
            availableLabel: destinationCarousel.availableLabel ?? "Available now",
            mapHint: destinationCarousel.mapHint ?? "Tap a marker on Java",
            selectDestination: destinationCarousel.selectDestination ?? "Your route",
          }}
        />
      </div>
    </section>
  );
}