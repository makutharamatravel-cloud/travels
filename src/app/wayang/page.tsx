import { PageIntro } from "@/components/layout/PageIntro";
import { SiteShell } from "@/components/SiteShell";
import { WayangOutlineStage } from "@/components/decor/WayangOutlineStage";
import { WayangCard } from "@/components/WayangCard";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getCharacters } from "@/lib/sheets/characters";

export const instant = false;

export async function generateMetadata() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return {
    title: `${dict.wayangPage.title} | ${dict.site.name}`,
    description: dict.wayangPage.intro,
  };
}

export default async function WayangIndexPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const page = dict.wayangPage;
  const characters = await getCharacters(locale);

  return (
    <SiteShell>
      <section className="border-b border-stone-200/80 bg-stone-100/50 px-6 py-16 lg:px-8 lg:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_280px]">
          <div className="text-center lg:text-left">
            <PageIntro
              align="left"
              eyebrow={page.eyebrow}
              title={page.title}
              subtitle={page.intro}
              className="mx-auto max-w-2xl lg:mx-0"
            />
          </div>
          <WayangOutlineStage className="paper-shadow mx-auto w-full max-w-[280px]" />
        </div>
      </section>

      <section className="px-6 py-16 lg:px-8">
        <div className="mx-auto max-w-6xl">
          {characters.length === 0 ? (
            <div className="rounded border border-dashed border-stone-300 bg-parchment p-10 text-center">
              <p className="font-sans text-sm text-charcoal/70">{page.empty}</p>
            </div>
          ) : (
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {characters.map((character) => (
                <WayangCard
                  key={character.slug}
                  character={character}
                  readStoryLabel={page.readStory}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </SiteShell>
  );
}