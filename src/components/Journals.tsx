import { SectionIntro } from "@/components/layout/SectionIntro";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export async function Journals() {
  const locale = await getLocale();
  const { journals } = getDictionary(locale);

  return (
    <section id={journals.id} className="scroll-mt-[var(--site-header-offset)] px-6 py-20 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <SectionIntro align="center" bordered={false} eyebrow={journals.eyebrow} />
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {journals.items.map((item) => (
            <figure key={item.name} className="border border-stone-200 bg-parchment p-8">
              <blockquote className="font-sans text-sm leading-relaxed text-charcoal/75">{item.text}</blockquote>
              <figcaption className="mt-6 font-sans text-xs tracking-wide text-charcoal/55">
                <span className="font-semibold text-charcoal">{item.name}</span>
                {" · "}
                {item.place}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}