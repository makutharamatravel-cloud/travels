import Image from "next/image";
import Link from "next/link";
import { SectionIntro } from "@/components/layout/SectionIntro";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export async function DestinationCarousel() {
  const locale = await getLocale();
  const { destinationCarousel } = getDictionary(locale);

  return (
    <section
      id="destinations"
      className="scroll-mt-[var(--site-header-offset)] border-t border-stone-200/80 px-6 py-20 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <SectionIntro
          align="center"
          bordered={false}
          eyebrow={destinationCarousel.eyebrow}
          title={destinationCarousel.title}
        />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {destinationCarousel.items.map((item) => (
            <article
              key={item.slug}
              className="paper-shadow flex flex-col overflow-hidden border border-stone-200 bg-parchment"
            >
              <div className="relative aspect-[4/3]">
                <Image src={item.image} alt={item.name} fill className="object-cover sepia-[.2]" sizes="25vw" />
                {!item.live ? (
                  <span className="absolute left-3 top-3 bg-charcoal/80 px-2 py-0.5 font-sans text-[8px] tracking-[0.15em] text-parchment uppercase">
                    {destinationCarousel.soonLabel}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-xl text-charcoal">{item.name}</h3>
                <p className="mt-2 flex-1 font-sans text-sm leading-relaxed text-charcoal/70">{item.body}</p>
                <Link
                  href={item.href}
                  className="mt-4 font-sans text-[10px] font-semibold tracking-[0.2em] text-gold uppercase hover:text-charcoal"
                >
                  {item.cta}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}