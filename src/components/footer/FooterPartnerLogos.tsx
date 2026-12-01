import Image from "next/image";
import Link from "next/link";
import { partnerPlatforms } from "@/lib/brand";

export function FooterPartnerLogos({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap items-center gap-2 ${className}`}>
      {partnerPlatforms.map((partner) => (
        <li key={partner.id}>
          <Link
            href={partner.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={partner.alt}
            className="inline-flex max-w-full rounded-md border border-parchment/10 bg-parchment/[0.04] px-3 py-2 transition hover:border-parchment/25 hover:bg-parchment/[0.08]"
          >
            <Image
              src={partner.src}
              alt={partner.alt}
              width={partner.width}
              height={partner.height}
              className="h-7 w-auto max-w-[9.5rem] object-contain object-left"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}