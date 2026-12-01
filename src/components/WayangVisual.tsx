import Image from "next/image";
import type { WayangCharacter } from "@/lib/sheets/characters";

const PLACEHOLDER = "/wayang/placeholder.svg";

type Props = {
  character: WayangCharacter;
  priority?: boolean;
  className?: string;
  alt?: string;
};

export function WayangVisual({ character, priority, className = "", alt = "" }: Props) {
  const src = character.imageUrl;

  if (src) {
    const isLocal = src.startsWith("/wayang/");
    return (
      <Image
        src={src}
        alt={alt}
        fill
        className={`object-cover ${isLocal ? "sepia-[0.2]" : "sepia-[0.35]"} ${className}`}
        sizes="(max-width: 1024px) 100vw, 50vw"
        priority={priority}
        unoptimized={src.includes("drive.google.com")}
      />
    );
  }

  return (
    <Image
      src={PLACEHOLDER}
      alt={alt}
      fill
      className={`object-cover ${className}`}
      sizes="(max-width: 1024px) 100vw, 50vw"
      priority={priority}
    />
  );
}