import Image from "next/image";
import Link from "next/link";
import { SectionIntro } from "@/components/layout/SectionIntro";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export async function ItineraryCta() {
  const locale = await getLocale();
  const { itineraryCta } = getDictionary(locale);

  return (
    <section id="itinerary" className="scroll-mt-[var(--site-header-offset)] bg-stone-100/60 px-6 py-20 lg:px-8">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:items-center">
        <div className="paper-shadow border border-stone-200 bg-parchment p-8">
          <h3 className="font-display text-xl text-charcoal">{itineraryCta.checklistTitle}</h3>
          <ul className="mt-6 space-y-4">
            {itineraryCta.checklist.map((line) => (
              <li
                key={line}
                className="flex gap-3 font-sans text-sm text-charcoal/75 before:font-display before:text-gold before:content-['—']"
              >
                {line}
              </li>
            ))}
          </ul>
          <Link
            href="/journeys"
            className="mt-8 block w-full bg-charcoal py-3 text-center font-sans text-[11px] font-semibold tracking-[0.2em] text-parchment uppercase hover:bg-charcoal/90"
          >
            {itineraryCta.formCta}
          </Link>
        </div>

        <div>
          <SectionIntro
            bordered={false}
            eyebrow={itineraryCta.eyebrow}
            title={itineraryCta.title}
            subtitle={itineraryCta.body}
          />
          <div className="paper-shadow relative mt-10 aspect-[4/3] max-w-md overflow-hidden rounded-sm">
            <Image
              src="/wayang/tree-of-life.jpg"
              alt="Gunungan wayang kulit — tree of life motif at Makutharama"
              fill
              className="object-cover sepia-[.35]"
              sizes="400px"
            />
          </div>
        </div>
      </div>
    </section>
  );
}