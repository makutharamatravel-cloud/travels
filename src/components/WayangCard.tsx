import Link from "next/link";
import type { WayangCharacter } from "@/lib/sheets/characters";
import { WayangVisual } from "@/components/WayangVisual";

export function WayangCard({
  character,
  readStoryLabel = "Read the story →",
}: {
  character: WayangCharacter;
  readStoryLabel?: string;
}) {
  return (
    <article className="group flex flex-col border border-stone-200 bg-parchment transition-shadow hover:shadow-lg">
      <div className="relative aspect-[4/5] overflow-hidden bg-stone-200/80">
        <WayangVisual
          character={character}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/75 to-transparent p-4 pt-16">
          <p className="font-sans text-[10px] tracking-[0.2em] text-gold uppercase">
            {character.symbol}
          </p>
          <h2 className="font-display text-xl text-parchment">{character.nama}</h2>
        </div>
      </div>
      <WayangCardBody character={character} />
    </article>
  );
}

function WayangCardBody({ character }: { character: WayangCharacter }) {
  const excerpt =
    character.description.length > 140
      ? `${character.description.slice(0, 137)}…`
      : character.description;

  return (
    <div className="flex flex-1 flex-col p-5">
      <p className="flex-1 font-sans text-sm leading-relaxed text-charcoal/70">
        {excerpt || "Story coming soon — ask your guide during the studio visit."}
      </p>
      <Link
        href={`/wayang/${character.slug}`}
        className="mt-4 font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal uppercase hover:text-gold"
      >
        Read the story →
      </Link>
    </div>
  );
}