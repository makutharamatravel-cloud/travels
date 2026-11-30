import Image from "next/image";
import { SectionIntro } from "@/components/layout/SectionIntro";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export async function Horizons() {
  const locale = await getLocale();
  const { horizons } = getDictionary(locale);

  return (
    <section id={horizons.id} className="border-t border-stone-200/80 px-6 py-20 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <SectionIntro align="center" bordered={false} eyebrow={horizons.eyebrow} />
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {horizons.items.map((item) => (
            <article key={item.title} className="paper-shadow flex flex-col overflow-hidden border border-stone-200 bg-parchment">
              <div className="relative aspect-[4/3]">
                <Image src={item.image} alt={item.title} fill className="object-cover sepia-[.25]" sizes="(max-width: 768px) 100vw, 33vw" />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-xl text-charcoal">{item.title}</h3>
                <p className="mt-3 flex-1 font-sans text-sm leading-relaxed text-charcoal/70">{item.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}