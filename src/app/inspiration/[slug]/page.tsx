import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/SiteShell";
import { getDictionary } from "@/i18n/get-dictionary";
import { getLocale } from "@/i18n/get-locale";
import { getInspirationPageCopy } from "@/lib/sheets/inspiration";

type Props = { params: Promise<{ slug: string }> };

export const instant = false;

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const pageCopy = await getInspirationPageCopy(locale);
  const post = pageCopy.posts.find((p) => p.slug === slug);
  if (!post) return { title: dict.inspirationPage.title };
  return { title: `${post.title} | ${dict.site.name}`, description: post.excerpt };
}

function categoryLabel(
  categories: readonly { slug: string; label: string }[],
  slug: string,
): string {
  return categories.find((c) => c.slug === slug)?.label ?? slug;
}

export default async function InspirationArticlePage({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const page = await getInspirationPageCopy(locale);
  const post = page.posts.find((p) => p.slug === slug);
  if (!post) notFound();

  const related = page.posts.filter((p) => p.slug !== slug && p.categorySlug === post.categorySlug).slice(0, 3);
  const fallbackRelated = page.posts.filter((p) => p.slug !== slug).slice(0, 3);
  const more = related.length ? related : fallbackRelated;

  return (
    <SiteShell>
      <article className="border-b border-stone-200 bg-parchment">
        <div className="relative mx-auto max-w-6xl px-6 pb-12 pt-10 lg:px-8 lg:pb-16 lg:pt-14">
          <Link
            href="/inspiration"
            className="font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal/50 uppercase hover:text-gold"
          >
            ← {page.eyebrow}
          </Link>

          <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
            <div>
              <p className="font-sans text-[10px] font-bold tracking-[0.18em] text-gold uppercase">
                {categoryLabel(page.categories, post.categorySlug)} · {post.dateLabel}
              </p>
              <h1 className="font-display mt-3 text-3xl leading-tight text-charcoal sm:text-4xl lg:text-[2.75rem]">
                {post.title}
              </h1>
              <p className="mt-2 font-sans text-sm text-charcoal/55">{post.author}</p>

              <div className="relative mt-8 aspect-[2/1] overflow-hidden rounded-2xl border border-stone-200 bg-stone-200">
                <Image
                  src={post.image}
                  alt=""
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 1024px) 100vw, 720px"
                />
              </div>

              <div className="mt-8 font-sans text-base leading-relaxed text-charcoal/85">
                <p className="whitespace-pre-line">{post.body?.trim() || post.excerpt}</p>
                <p className="mt-6 text-charcoal/65">
                  {page.articleCta}{" "}
                  <Link
                    href="/journeys"
                    className="font-semibold text-charcoal underline decoration-gold/60 hover:text-gold"
                  >
                    /journeys
                  </Link>
                  .
                </p>
              </div>
            </div>

            <aside className="rounded-xl border border-stone-200 bg-white p-5 lg:sticky lg:top-[calc(var(--site-header-offset)+1rem)]">
              <p className="font-sans text-[10px] font-bold tracking-[0.18em] text-gold uppercase">
                {page.relatedTitle}
              </p>
              <ul className="mt-4 space-y-4">
                {more.map((item) => (
                  <li key={item.slug}>
                    <Link href={`/inspiration/${item.slug}`} className="group flex gap-3">
                      <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md bg-stone-200">
                        <Image src={item.image} alt="" fill className="object-cover" sizes="80px" />
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-2 font-display text-sm leading-snug text-charcoal group-hover:text-gold">
                          {item.title}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </article>
    </SiteShell>
  );
}