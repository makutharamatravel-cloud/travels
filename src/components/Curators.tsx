import Image from "next/image";
import { RevealOnScroll } from "@/components/decor/RevealOnScroll";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export async function Curators() {
  const locale = await getLocale();
  const { curators } = getDictionary(locale);

  return (
    <section
      id={curators.id}
      className="scroll-mt-[var(--site-header-offset)] border-t border-stone-200/80 px-6 py-20 lg:px-8"
    >
      <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-2 lg:items-center">
        <RevealOnScroll className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="paper-shadow relative aspect-square w-[78%] overflow-hidden rounded-sm">
            <Image
              src="https://images.unsplash.com/photo-1555899434-94d1368aa7af?auto=format&fit=crop&w=700&q=80"
              alt="Heritage alley in Jakarta"
              fill
              className="object-cover grayscale sepia-[.4]"
              sizes="(max-width: 1024px) 80vw, 40vw"
            />
          </div>
          <div className="paper-shadow absolute top-[18%] right-0 w-[55%] overflow-hidden rounded-sm border-4 border-white">
            <div className="relative aspect-[4/3]">
              <Image
                src="https://images.unsplash.com/photo-1578662996442-48f60103fc96?auto=format&fit=crop&w=600&q=80"
                alt="Wayang puppet detail"
                fill
                className="object-cover sepia-[.45]"
                sizes="280px"
              />
            </div>
          </div>
        </RevealOnScroll>

        <RevealOnScroll delayMs={120}>
          <div>
            <h2 className="laora-section-title">{curators.title}</h2>
            <ol className="mt-10 space-y-8">
              {curators.points.map((point) => (
                <li key={point.n} className="flex gap-5">
                  <span className="font-display text-2xl text-gold">{point.n}.</span>
                  <div>
                    <h3 className="font-sans text-sm font-semibold tracking-wide text-charcoal uppercase">
                      {point.title}
                    </h3>
                    <p className="mt-2 font-sans text-sm leading-relaxed text-charcoal/70">{point.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </RevealOnScroll>
      </div>
    </section>
  );
}