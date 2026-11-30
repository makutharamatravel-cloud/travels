import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/SiteShell";
import { WayangVisual } from "@/components/WayangVisual";
import { getLocale } from "@/i18n/get-locale";
import { getCharacterBySlug } from "@/lib/sheets/characters";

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
  const character = await getCharacterBySlug(slug, locale);
  if (!character) notFound();

  return (
    <SiteShell>
      <article className="px-6 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:items-start">
          <label className="sr-only">{character.nama}</label>
          <div className="paper-shadow relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden bg-stone-200">
            <WayangVisual character={character} priority />
          </div>
          <div>
            <Link
              href="/wayang"
              className="font-sans text-[10px] tracking-[0.2em] text-charcoal/55 uppercase hover:text-charcoal"
            >
              ← All characters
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
            <Link
              href="/journeys"
              className="mt-10 inline-block border border-charcoal px-6 py-3 font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal uppercase hover:bg-charcoal hover:text-parchment"
            >
              Book a journey to hear this story live
            </Link>
          </div>
        </div>
      </article>
    </SiteShell>
  );
}
