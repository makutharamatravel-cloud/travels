import Link from "next/link";
import { PageIntro } from "@/components/layout/PageIntro";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export const instant = false;

export async function generateMetadata() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return {
    title: `${dict.aboutPage.title} | ${dict.site.name}`,
    description: dict.aboutPage.intro,
  };
}

export default async function AboutPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const { aboutPage: page } = dict;

  return (
    <SiteShell>
      <section className="border-b border-stone-200/80 bg-stone-100/50 px-6 py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl">
          <PageIntro
            align="center"
            bordered={false}
            eyebrow={page.subtitle}
            title={page.title}
            subtitle={page.intro}
          />
        </div>
      </section>

      <section className="px-6 py-16 lg:px-8">
        <div className="mx-auto grid max-w-4xl gap-10">
          {page.sections.map((block) => (
            <article key={block.title} className="border-l-2 border-gold pl-6">
              <h2 className="laora-section-title !mt-0">{block.title}</h2>
              <p className="mt-3 laora-section-subtitle !mt-3">{block.body}</p>
            </article>
          ))}
          <Link
            href="/journeys"
            className="inline-block w-fit border border-charcoal px-6 py-3 font-sans text-[10px] font-semibold tracking-[0.25em] text-charcoal uppercase hover:bg-charcoal hover:text-parchment"
          >
            {page.cta}
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}