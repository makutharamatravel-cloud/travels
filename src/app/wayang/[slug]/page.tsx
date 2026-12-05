import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/SiteShell";
import { WayangVisual } from "@/components/WayangVisual";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { WayangDetailNavigation } from "@/components/WayangDetailNavigation";
import { getCharacterBySlug, getCharacters } from "@/lib/sheets/characters";

export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const character = await getCharacterBySlug(slug, locale);
  if (!character) return { title: "Character not found" };
  return {
    title: `${character.nama} — ${character.symbol} | Wayang`,
    description: character.description.slice(0, 160),
  };
}

export default async function WayangDetailPage({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const page = dict.wayangPage;

  const [character, allCharacters] = await Promise.all([
    getCharacterBySlug(slug, locale),
    getCharacters(locale),
  ]);
  if (!character) notFound();

  const navLabels = {
    prev: page.prevCharacter,
    next: page.nextCharacter,
    moreHeading: page.moreCharacters,
  };

  return (
    <SiteShell>
      <article className="px-6 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
            <div className="relative aspect-[4/5] overflow-hidden bg-stone-200/80">
              <WayangVisual
                character={character}
                priority
                alt={character.nama}
              />
            </div>
            <div>
              <Link
                href="/wayang"
                className="font-sans text-[10px] tracking-[0.2em] text-charcoal/55 uppercase hover:text-charcoal"
              >
                {page.backToAll}
              </Link>
              <p className="mt-6 font-sans text-[11px] tracking-[0.35em] text-gold uppercase">
                {character.symbol}
              </p>
              <h1 className="font-display mt-2 text-4xl text-charcoal sm:text-5xl">
                {character.nama}
              </h1>
              <div className="mt-8 space-y-4 font-sans text-base leading-relaxed text-charcoal/75">
                {character.description.split(/\n\n+/).map((paragraph) => (
                  <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                ))}
              </div>
              <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/journeys"
                  className="inline-block border border-charcoal px-6 py-3 text-center font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal uppercase hover:bg-charcoal hover:text-parchment"
                >
                  {page.bookJourney}
                </Link>
              </div>
            </div>
          </div>
          <WayangDetailNavigation
            currentSlug={slug}
            characters={allCharacters}
            labels={navLabels}
          />
        </div>
      </article>
    </SiteShell>
  );
}