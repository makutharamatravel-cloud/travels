import Image from "next/image";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { FooterContactBar } from "@/components/footer/FooterContactBar";
import { FooterSocialLinks } from "@/components/footer/FooterSocialLinks";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { brandAssets } from "@/lib/brand";

function FooterLinkList({
  title,
  links,
}: {
  title: string;
  links: readonly { label: string; href: string }[];
}) {
  return (
    <div>
      <h3 className="font-sans text-sm font-semibold text-parchment">{title}</h3>
      <div className="mt-2 h-px w-10 bg-gold/70" aria-hidden />
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={`${title}-${link.label}`}>
            <Link
              href={link.href}
              className="group flex items-center gap-2 font-sans text-sm text-parchment/72 transition hover:text-parchment"
            >
              <span className="text-gold/80 transition group-hover:text-gold" aria-hidden>
                ›
              </span>
              <span>{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function Footer() {
  const locale = await getLocale();
  const { footer, site } = getDictionary(locale);

  return (
    <footer className="relative mt-16 bg-charcoal text-parchment/90">
      <div className="relative z-[2] -translate-y-10">
        <FooterContactBar labels={footer.contactBar} />
      </div>

      <div className="border-t border-parchment/10 px-6 pb-12 pt-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <BrandLogo variant="full" className="h-14 w-auto max-w-[11rem] brightness-110" />
            <p className="sr-only">{site.name}</p>
            <p className="mt-1 font-sans text-xs font-medium tracking-wide text-gold/90">{footer.tagline}</p>
            <h3 className="mt-5 font-sans text-sm font-semibold text-parchment">{footer.aboutTitle}</h3>
            <p className="mt-2 font-sans text-sm leading-relaxed text-parchment/68">{footer.blurb}</p>
            <p className="mt-5 flex gap-2 font-sans text-sm leading-relaxed text-parchment/75">
              <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-gold" fill="currentColor" aria-hidden>
                <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 2.5-2.5 2.5 2.5 0 0 1-2.5 2.5Z" />
              </svg>
              <span>{footer.address}</span>
            </p>
            <FooterSocialLinks items={footer.social} />
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:col-span-5">
            <FooterLinkList title={footer.destinationsTitle} links={footer.destinationLinks} />
            <FooterLinkList title={footer.linksTitle} links={footer.usefulLinks} />
          </div>

          <div className="lg:col-span-3">
            <p className="font-sans text-[9px] font-bold tracking-[0.16em] text-parchment/45 uppercase">
              {footer.paymentHeading}
            </p>
            <p className="mt-1 font-sans text-[10px] text-parchment/55">{footer.paymentSub}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {footer.paymentMethods.map((method) => (
                <span
                  key={method}
                  className="rounded-md border border-parchment/15 bg-parchment/10 px-2.5 py-1 font-sans text-[10px] font-bold tracking-wide text-parchment uppercase"
                >
                  {method}
                </span>
              ))}
            </div>
            <p className="mt-2 font-sans text-[10px] text-parchment/50">Midtrans</p>

            <p className="mt-8 font-sans text-[9px] font-bold tracking-[0.16em] text-parchment/45 uppercase">
              {footer.partnersHeading}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Image
                src={brandAssets.tripadvisor.src}
                alt={brandAssets.tripadvisor.alt}
                width={brandAssets.tripadvisor.width}
                height={brandAssets.tripadvisor.height}
                className="h-14 w-auto rounded-md bg-white px-2 py-1"
              />
              <Image
                src={brandAssets.travelers10k.src}
                alt={brandAssets.travelers10k.alt}
                width={brandAssets.travelers10k.width}
                height={brandAssets.travelers10k.height}
                className="h-12 w-auto rounded-md bg-white px-2 py-1"
              />
            </div>
            <ul className="mt-3 space-y-1 font-sans text-[10px] text-parchment/55">
              {footer.partnerNames.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mx-auto mt-12 max-w-6xl border-t border-parchment/15 pt-8 text-center font-sans text-xs text-parchment/45 sm:text-left">
          {footer.legal}
        </p>
      </div>
    </footer>
  );
}