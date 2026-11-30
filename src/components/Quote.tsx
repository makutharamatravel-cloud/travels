import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";

export async function Quote() {
  const locale = await getLocale();
  const { quote } = getDictionary(locale);

  return (
    <section className="border-y border-stone-200/80 bg-stone-100/40 px-6 py-16 lg:px-8">
      <blockquote className="mx-auto max-w-3xl text-center">
        <p className="font-display text-2xl leading-relaxed text-charcoal italic sm:text-3xl">{quote.text}</p>
        <footer className="mt-6 font-sans text-xs tracking-[0.2em] text-charcoal/55 uppercase">{quote.attribution}</footer>
      </blockquote>
    </section>
  );
}