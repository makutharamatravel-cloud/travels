import Link from "next/link";
import type { WayangCharacter } from "@/lib/sheets/characters";
import { WayangVisual } from "@/components/WayangVisual";

export type WayangNavLabels = {
  prev: string;
  next: string;
  moreHeading: string;
};

function neighbor(
  characters: WayangCharacter[],
  index: number,
  delta: number,
): WayangCharacter | null {
  if (characters.length < 2 || index < 0) return null;
  const nextIndex = (index + delta + characters.length) % characters.length;
  return characters[nextIndex] ?? null;
}

export function wayangNeighbors(characters: WayangCharacter[], currentSlug: string) {
  const index = characters.findIndex((c) => c.slug === currentSlug);
  return {
    index,
    prev: neighbor(characters, index, -1),
    next: neighbor(characters, index, 1),
  };
}

function WayangPrevNextRow({
  currentSlug,
  characters,
  labels,
}: {
  currentSlug: string;
  characters: WayangCharacter[];
  labels: Pick<WayangNavLabels, "prev" | "next">;
}) {
  const { prev, next } = wayangNeighbors(characters, currentSlug);
  if (!prev && !next) return null;

  const linkClass =
    "group flex min-w-0 flex-1 items-center gap-2 font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal/65 uppercase transition hover:text-charcoal";
  const nameClass = "truncate font-display text-base tracking-normal text-charcoal";

  return (
    <nav
      className="flex items-stretch justify-between gap-6 border-y border-stone-200/90 py-5"
      aria-label={`${labels.prev} / ${labels.next}`}
    >
      {prev ? (
        <Link
          href={`/wayang/${encodeURIComponent(prev.slug)}`}
          className={`${linkClass} justify-start`}
        >
          <span className="shrink-0 text-gold" aria-hidden>
            ←
          </span>
          <span className="min-w-0 text-left">
            <span className="block text-[9px] text-charcoal/45">{labels.prev}</span>
            <span className={`${nameClass} block`}>{prev.nama}</span>
          </span>
        </Link>
      ) : (
        <span className="flex-1" aria-hidden />
      )}
      {next ? (
        <Link
          href={`/wayang/${encodeURIComponent(next.slug)}`}
          className={`${linkClass} justify-end text-right`}
        >
          <span className="min-w-0 text-right">
            <span className="block text-[9px] text-charcoal/45">{labels.next}</span>
            <span className={`${nameClass} block`}>{next.nama}</span>
          </span>
          <span className="shrink-0 text-gold" aria-hidden>
            →
          </span>
        </Link>
      ) : (
        <span className="flex-1" aria-hidden />
      )}
    </nav>
  );
}

export function WayangDetailNavigation({
  currentSlug,
  characters,
  labels,
}: {
  currentSlug: string;
  characters: WayangCharacter[];
  labels: WayangNavLabels;
}) {
  const others = characters.filter((c) => c.slug !== currentSlug);

  if (others.length === 0 && characters.length < 2) return null;

  return (
    <div className="mt-14 lg:mt-16">
      <WayangPrevNextRow currentSlug={currentSlug} characters={characters} labels={labels} />
      {others.length > 0 ? (
        <div className="mt-10">
          <h2 className="font-display text-2xl text-charcoal">{labels.moreHeading}</h2>
          <ul className="mt-5 flex gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8">
            {characters.map((character) => {
              const active = character.slug === currentSlug;
              return (
                <li key={character.slug} className="w-24 shrink-0 sm:w-auto">
                  <Link
                    href={`/wayang/${encodeURIComponent(character.slug)}`}
                    className={`group block overflow-hidden border bg-parchment transition ${
                      active
                        ? "border-gold ring-2 ring-gold/35"
                        : "border-stone-200 hover:border-gold/45 hover:shadow-md"
                    }`}
                    aria-current={active ? "page" : undefined}
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-stone-200/80">
                      <WayangVisual
                        character={character}
                        className="transition duration-300 group-hover:scale-[1.05]"
                        alt={character.nama}
                      />
                    </div>
                    <p className="truncate px-2 py-2 font-sans text-[10px] font-semibold tracking-wide text-charcoal uppercase">
                      {character.nama}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}