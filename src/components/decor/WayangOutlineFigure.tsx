import Image from "next/image";
import {
  isWayangOutlineSlug,
  wayangOutlineStrokes,
  wayangOutlineViewBox,
  type WayangOutlineSlug,
} from "@/lib/wayang-outlines";

type Props = {
  slug: WayangOutlineSlug;
  className?: string;
  animate?: boolean;
  showPhoto?: boolean;
};

export function WayangOutlineFigure({
  slug,
  className = "",
  animate = true,
  showPhoto = true,
}: Props) {
  const strokes = wayangOutlineStrokes[slug];

  return (
    <div className={`relative overflow-hidden bg-stone-200/90 ${className}`}>
      {showPhoto && (
        <Image
          src={`/wayang/${slug}.jpg`}
          alt=""
          fill
          className="object-cover opacity-[0.35] sepia-[0.55] contrast-[1.05]"
          sizes="(max-width: 768px) 80vw, 280px"
        />
      )}
      <svg
        viewBox={wayangOutlineViewBox}
        className="absolute inset-0 h-full w-full text-gold"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        {strokes.map((stroke, i) => (
          <path
            key={`${slug}-${i}`}
            d={stroke.d}
            stroke="currentColor"
            strokeWidth={stroke.width ?? 1.25}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={stroke.fill ?? "none"}
            className={
              animate
                ? `laora-stroke-draw-wayang ${stroke.delayClass ?? (i === 0 ? "" : `laora-stroke-delay-${Math.min(i, 4)}`)}`
                : undefined
            }
          />
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/70 to-transparent px-3 pb-3 pt-12">
        <span className="font-sans text-[9px] tracking-[0.25em] text-parchment/90 uppercase">
          {slug.replace("-", " ")}
        </span>
      </div>
    </div>
  );
}

export function WayangOutlineFigureFromSlug({
  slug,
  ...rest
}: Omit<Props, "slug"> & { slug: string }) {
  if (!isWayangOutlineSlug(slug)) return null;
  return <WayangOutlineFigure slug={slug} {...rest} />;
}