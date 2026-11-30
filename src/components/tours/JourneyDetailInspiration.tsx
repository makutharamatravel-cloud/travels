import Image from "next/image";
import Link from "next/link";
import type { InspirationPost } from "@/lib/inspiration/types";

export function JourneyDetailInspiration({
  title,
  readMore,
  posts,
}: {
  title: string;
  readMore: string;
  posts: InspirationPost[];
}) {
  if (posts.length === 0) return null;

  return (
    <section className="border-t border-stone-200 bg-parchment/30 py-16">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <h2 className="font-display text-2xl text-charcoal sm:text-3xl">{title}</h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <li key={post.slug}>
              <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition hover:border-gold/45 hover:shadow-md">
                <Link href={`/inspiration/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-stone-200">
                  <Image
                    src={post.image}
                    alt=""
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="flex flex-1 flex-col px-4 py-4 sm:px-5 sm:py-5">
                  <p className="font-sans text-[10px] font-semibold tracking-[0.14em] text-gold uppercase">
                    {post.author}
                    <span className="mx-1.5 font-normal text-stone-300">·</span>
                    <span className="font-medium text-charcoal/45">{post.dateLabel}</span>
                  </p>
                  <h3 className="font-display mt-2 text-lg leading-snug text-charcoal line-clamp-2">
                    <Link href={`/inspiration/${post.slug}`} className="hover:text-charcoal/85">
                      {post.title}
                    </Link>
                  </h3>
                  <p className="mt-2 flex-1 font-sans text-sm leading-relaxed text-charcoal/65 line-clamp-3">
                    {post.excerpt}
                  </p>
                  <Link
                    href={`/inspiration/${post.slug}`}
                    className="mt-4 font-sans text-[11px] font-semibold tracking-[0.14em] text-charcoal uppercase hover:text-gold"
                  >
                    {readMore} →
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}