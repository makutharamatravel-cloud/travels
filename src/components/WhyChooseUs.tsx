import Image from "next/image";
import Link from "next/link";
import { RevealOnScroll } from "@/components/decor/RevealOnScroll";
import { SectionIntro } from "@/components/layout/SectionIntro";
import {
  WhyChoosePillarIcon,
  type WhyChooseIconId,
} from "@/components/why/WhyChoosePillarIcon";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export async function WhyChooseUs() {
  const locale = await getLocale();
  const { whyChooseUs } = getDictionary(locale);

  return (
    <section
      id="why-choose-us"
      className="laora-why-choose scroll-mt-[var(--site-header-offset)] relative overflow-hidden border-y border-stone-200/80 px-6 py-20 lg:px-8 lg:py-24"
    >
      <div
        className="laora-popular-tours-bg pointer-events-none absolute inset-0 opacity-70"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-gold/[0.07] blur-3xl"
        aria-hidden
      />

      <div className="relative mx-auto max-w-6xl">
        <RevealOnScroll>
          <SectionIntro
            eyebrow={whyChooseUs.eyebrow}
            title={whyChooseUs.title}
            subtitle={whyChooseUs.subtitle}
          />
        </RevealOnScroll>

        <RevealOnScroll delayMs={60} className="mt-10">
          <ul className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-6 gap-y-4 rounded-2xl border border-stone-200/90 bg-white/80 px-6 py-5 shadow-[0_8px_40px_-16px_rgba(44,40,36,0.12)] backdrop-blur-sm sm:gap-x-0">
            {whyChooseUs.stats.map((stat, index) => (
              <li
                key={stat.label}
                className={`text-center sm:min-w-[7.25rem] sm:flex-1 sm:px-4 sm:text-left ${index > 0 ? "sm:border-l sm:border-stone-200/90" : ""}`}
              >
                <p className="font-display text-2xl font-semibold tracking-tight text-charcoal sm:text-[1.65rem]">
                  {stat.value}
                </p>
                <p className="mt-0.5 font-sans text-[11px] font-medium tracking-[0.12em] text-charcoal/55 uppercase">
                  {stat.label}
                </p>
              </li>
            ))}
          </ul>
        </RevealOnScroll>

        <div className="mt-14 grid gap-6 lg:grid-cols-12 lg:gap-7">
          <RevealOnScroll className="lg:col-span-5 lg:row-span-2">
            <StoryPanel panel={whyChooseUs.panel} />
          </RevealOnScroll>

          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7 lg:gap-5">
            {whyChooseUs.items.map((item, index) => (
              <RevealOnScroll key={item.title} delayMs={80 + index * 70}>
                <PillarCard
                  icon={item.icon as WhyChooseIconId}
                  title={item.title}
                  body={item.body}
                  highlight={item.highlight}
                />
              </RevealOnScroll>
            ))}
          </div>
        </div>

        <RevealOnScroll delayMs={120} className="mt-12 flex flex-col items-center gap-4 text-center">
          <p className="max-w-xl laora-section-subtitle !mt-0 text-center sm:text-[13px]">
            {whyChooseUs.closing}
          </p>
          <Link
            href={whyChooseUs.cta.href}
            className="inline-flex items-center justify-center rounded-lg border-2 border-charcoal bg-charcoal px-8 py-3.5 font-sans text-[11px] font-bold tracking-[0.14em] text-parchment uppercase transition hover:border-gold hover:bg-gold"
          >
            {whyChooseUs.cta.label}
          </Link>
        </RevealOnScroll>
      </div>
    </section>
  );
}

function StoryPanel({
  panel,
}: {
  panel: { eyebrow: string; title: string; body: string; caption: string };
}) {
  return (
    <div className="paper-shadow flex h-full min-h-[22rem] flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-parchment lg:min-h-full">
      <div className="relative aspect-[5/4] w-full shrink-0 sm:aspect-[16/11]">
        <Image
          src="/journeys/jakarta-full-day.jpg"
          alt=""
          fill
          className="object-cover"
          sizes="(max-width: 1024px) 100vw, 420px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/25 to-transparent" />
        <div className="absolute right-4 bottom-4 left-4">
          <p className="text-[10px] font-medium tracking-[0.28em] text-gold uppercase">{panel.eyebrow}</p>
          <p className="font-display mt-2 text-2xl leading-tight text-parchment sm:text-[2rem]">{panel.title}</p>
        </div>
        <div className="absolute top-4 right-4 w-[38%] overflow-hidden rounded-lg border-2 border-white/90 shadow-lg">
          <div className="relative aspect-square">
            <Image
              src="/wayang/arjuna.jpg"
              alt=""
              fill
              className="object-cover sepia-[.2]"
              sizes="160px"
            />
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-4 p-6 sm:p-7">
        <p className="font-sans text-xs leading-relaxed text-charcoal/75 sm:text-[13px]">{panel.body}</p>
        <p className="border-t border-stone-200/90 pt-4 font-sans text-xs leading-relaxed text-charcoal/55 italic">
          {panel.caption}
        </p>
      </div>
    </div>
  );
}

function PillarCard({
  icon,
  title,
  body,
  highlight,
}: {
  icon: WhyChooseIconId;
  title: string;
  body: string;
  highlight: string;
}) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-[0_6px_28px_-10px_rgba(44,40,36,0.14)] transition duration-300 hover:-translate-y-0.5 hover:border-gold/45 hover:shadow-[0_14px_40px_-12px_rgba(44,40,36,0.2)]">
      <div className="relative flex items-center justify-center bg-gradient-to-br from-stone-100 via-parchment to-gold/10 px-5 py-8">
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(115deg, transparent, transparent 14px, rgb(154 123 79 / 0.06) 14px, rgb(154 123 79 / 0.06) 15px)",
          }}
          aria-hidden
        />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-gold/25 bg-white/90 text-gold shadow-inner">
          <WhyChoosePillarIcon id={icon} className="h-11 w-11" />
        </div>
        <span className="absolute top-3 right-3 max-w-[9rem] rounded-md bg-charcoal px-2.5 py-1 text-right font-sans text-[9px] font-bold leading-tight tracking-[0.06em] text-parchment uppercase">
          {highlight}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="font-display text-lg leading-snug text-charcoal sm:text-xl">{title}</h3>
        <p className="mt-2.5 flex-1 font-sans text-xs leading-relaxed text-charcoal/72 sm:text-[13px]">{body}</p>
      </div>
      <div
        className="h-0.5 origin-left scale-x-0 bg-gradient-to-r from-gold/20 via-gold to-gold/20 transition duration-500 group-hover:scale-x-100"
        aria-hidden
      />
    </article>
  );
}