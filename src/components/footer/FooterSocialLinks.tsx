import Link from "next/link";
import { getWhatsAppUrl } from "@/lib/site-contact";

type SocialItem = {
  id: "whatsapp" | "instagram" | "tripadvisor" | "youtube";
  href: string;
  label: string;
};

/** Bare homepages (instagram.com/) are placeholders, not the studio profile. */
function isSpecificProfile(href: string): boolean {
  try {
    const path = new URL(href).pathname.replace(/\/+$/, "");
    return path.length > 1;
  } catch {
    return false;
  }
}

function SocialIcon({ id }: { id: SocialItem["id"] }) {
  if (id === "whatsapp") {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
      </svg>
    );
  }
  if (id === "instagram") {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M7.03 2h9.94A5.03 5.03 0 0 1 22 7.03v9.94A5.03 5.03 0 0 1 16.97 22H7.03A5.03 5.03 0 0 1 2 16.97V7.03A5.03 5.03 0 0 1 7.03 2zm9.94 18a3.03 3.03 0 0 0 3.03-3.03V7.03A3.03 3.03 0 0 0 16.97 4H7.03A3.03 3.03 0 0 0 4 7.03v9.94a3.03 3.03 0 0 0 3.03 3.03h9.94zM12 7.25A4.75 4.75 0 1 1 7.25 12 4.75 4.75 0 0 1 12 7.25zm0 2a2.75 2.75 0 1 0 2.75 2.75A2.75 2.75 0 0 0 12 9.25zM17.5 6.5a1 1 0 1 1-1 1 1 1 0 0 1 1-1z" />
      </svg>
    );
  }
  if (id === "tripadvisor") {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M12 3c1.8 1.5 4.1 2.4 6.6 2.5-.1 3.8-1.3 7.5-3.3 10.5-2.6 3.9-6.2 5.5-6.2 5.5S5.5 19.9 2.9 16C.9 13 -.3 9.3-.3 5.5 2.2 5.4 4.5 4.5 6.3 3 8.1 4.5 10.4 5.4 13 5.5c-.1-1-.1-1.7-.1-2.5H12z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M21.8 8.001a2.75 2.75 0 0 0-2.749-2.748H4.948A2.75 2.75 0 0 0 2.2 8.001v8a2.75 2.75 0 0 0 2.748 2.749h14.103A2.75 2.75 0 0 0 21.8 16v-8zM10.5 15.5v-7l6 3.5-6 3.5z" />
    </svg>
  );
}

export function FooterSocialLinks({ items }: { items: readonly SocialItem[] }) {
  return (
    <ul className="mt-6 flex flex-wrap gap-2">
      {items.map((item) => {
        const href = item.id === "whatsapp" ? getWhatsAppUrl() : item.href;
        if (item.id !== "whatsapp" && !isSpecificProfile(href)) return null;
        return (
          <li key={item.id}>
            <Link
              href={href}
              target={item.id === "whatsapp" ? undefined : "_blank"}
              rel={item.id === "whatsapp" ? undefined : "noopener noreferrer"}
              className="flex h-10 w-10 items-center justify-center rounded-md border border-parchment/20 bg-parchment/5 text-parchment/85 transition hover:border-gold/50 hover:bg-gold/15 hover:text-gold"
              aria-label={item.label}
            >
              <SocialIcon id={item.id} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}