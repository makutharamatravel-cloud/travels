"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { GununganSilhouette } from "@/components/decor/GununganSilhouette";
import { SectionIntro } from "@/components/layout/SectionIntro";
import type { InspirationPageCopy, InspirationPost } from "@/lib/inspiration/types";

const PER_PAGE = 6;

function categoryLabel(copy: InspirationPageCopy, slug: string): string {
  return copy.categories.find((c) => c.slug === slug)?.label ?? slug;
}

export function InspirationHub({ copy }: { copy: InspirationPageCopy }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const categoryParam = searchParams.get("category") ?? "all";
  const qParam = searchParams.get("q") ?? "";
  const pageParam = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [query, setQuery] = useState(qParam);
  const [carousel, setCarousel] = useState(0);

  useEffect(() => {
    setQuery(qParam);
  }, [qParam]);

  const featured = useMemo(
    () => copy.posts.filter((p) => p.featured).slice(0, 5),
    [copy.posts],
  );

  const carouselPosts = featured.length >= 2 ? featured : copy.posts.slice(0, Math.min(5, copy.posts.length));

  useEffect(() => {
    if (carouselPosts.length <= 1) return;
    const id = window.setInterval(() => {
      setCarousel((i) => (i + 1) % carouselPosts.length);
    }, 7000);
    return () => window.clearInterval(id);
  }, [carouselPosts.length]);

  const filtered = useMemo(() => {
    const q = qParam.trim().toLowerCase();
    return copy.posts.filter((p) => {
      if (categoryParam !== "all" && p.categorySlug !== categoryParam) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.excerpt} ${categoryLabel(copy, p.categorySlug)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [copy, categoryParam, qParam]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const page = Math.min(pageParam, totalPages);
  const pageSlice = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const spotlight = carouselPosts[0] ?? copy.posts[0];
  const usesPopularFlag = copy.posts.some((p) => typeof p.popular === "boolean");
  const popular = usesPopularFlag
    ? copy.posts.filter((p) => p.popular)
    : copy.posts.filter((p) => p.slug !== spotlight?.slug).slice(0, 4);

  const pushParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === "" || (k === "category" && v === "all") || (k === "page" && v === "1")) {
          next.delete(k);
        } else {
          next.set(k, v);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    pushParams({ q: query.trim() || null, page: "1" });
  }

  return (
    <div className="relative overflow-hidden border-b border-stone-200 bg-parchment">
      <div className="laora-popular-tours-bg pointer-events-none absolute inset-0 opacity-40" aria-hidden />

      <div className="relative border-b border-stone-200/80 bg-white/70">
        <div className="mx-auto max-w-6xl px-6 py-10 lg:px-8 lg:py-12">
          <SectionIntro
            eyebrow={copy.eyebrow}
            title={copy.title}
            titleScript={copy.titleScript}
            subtitle={copy.intro}
            bordered={false}
            className="max-w-2xl"
          />

          {carouselPosts.length > 0 ? (
            <div className="relative mt-10 overflow-hidden rounded-2xl border border-stone-200/90 bg-charcoal shadow-[0_20px_50px_-24px_rgb(44_40_36/0.35)]">
              <div className="relative aspect-[16/9] w-full sm:aspect-[21/9]">
                {carouselPosts.map((post, i) => (
                  <Link
                    key={post.slug}
                    href={`/inspiration/${post.slug}`}
                    className={`absolute inset-0 transition-opacity duration-700 ${
                      i === carousel ? "opacity-100" : "pointer-events-none opacity-0"
                    }`}
                    aria-hidden={i !== carousel}
                  >
                    <Image src={post.image} alt="" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 1100px" priority={i === 0} />
                    <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/55 to-charcoal/20" />
                    <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
                      <p className="font-sans text-[10px] font-bold tracking-[0.2em] text-gold uppercase">
                        {copy.featuredEyebrow} · {categoryLabel(copy, post.categorySlug)}
                      </p>
                      <h2 className="mt-2 max-w-3xl font-display text-2xl leading-tight text-parchment sm:text-3xl lg:text-4xl">
                        {post.title}
                      </h2>
                      <p className="mt-3 line-clamp-2 max-w-2xl font-sans text-sm text-parchment/85 sm:text-base">
                        {post.excerpt}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-2 font-sans text-[10px] font-semibold tracking-[0.16em] text-gold uppercase">
                        {copy.readMore} →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {carouselPosts.length > 1 ? (
                <div className="absolute bottom-4 right-4 flex gap-1.5 sm:bottom-6 sm:right-6">
                  {carouselPosts.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Slide ${i + 1}`}
                      onClick={() => setCarousel(i)}
                      className={`h-2 w-2 rounded-full transition ${
                        i === carousel ? "w-6 bg-gold" : "bg-parchment/50 hover:bg-parchment/80"
                      }`}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="relative mx-auto max-w-6xl px-6 py-10 lg:px-8 lg:py-12">
        <div className="flex flex-col gap-4 border-b border-stone-200/80 pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            <CategoryPill
              active={categoryParam === "all"}
              href={buildHref(pathname, searchParams, { category: null, page: null })}
            >
              {copy.allLabel}
            </CategoryPill>
            {copy.categories.map((c) => (
              <CategoryPill
                key={c.slug}
                active={categoryParam === c.slug}
                href={buildHref(pathname, searchParams, {
                  category: c.slug,
                  page: null,
                })}
              >
                {c.label}
              </CategoryPill>
            ))}
          </div>

          <form onSubmit={submitSearch} className="flex w-full max-w-md gap-2">
            <div className="relative flex-1">
              <GununganSilhouette
                animate={false}
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-3 -translate-y-1/2 text-gold/60"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={copy.searchPlaceholder}
                className="input-admin w-full pl-9 font-sans text-sm"
              />
            </div>
            <button
              type="submit"
              className="shrink-0 rounded-md bg-charcoal px-4 py-2 font-sans text-[10px] font-bold tracking-[0.14em] text-parchment uppercase"
            >
              {copy.searchButton}
            </button>
          </form>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(280px,320px)] lg:gap-12">
          <div>
            {pageSlice.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-300 bg-white/60 px-6 py-16 text-center font-sans text-sm text-charcoal/60">
                {copy.noResults}
              </p>
            ) : (
              <ul className="grid gap-6 sm:grid-cols-2">
                {pageSlice.map((post) => (
                  <ArticleCard key={post.slug} post={post} copy={copy} />
                ))}
              </ul>
            )}

            {totalPages > 1 ? (
              <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
                <PageLink
                  disabled={page <= 1}
                  href={buildHref(pathname, searchParams, { page: page > 2 ? String(page - 1) : null })}
                  label={copy.prevPage}
                />
                {paginationRange(page, totalPages).map((p) =>
                  p === "…" ? (
                    <span key={`e-${p}`} className="px-2 font-sans text-sm text-charcoal/40">
                      …
                    </span>
                  ) : (
                    <Link
                      key={p}
                      href={buildHref(pathname, searchParams, {
                        page: p === 1 ? null : String(p),
                      })}
                      className={`flex h-9 min-w-9 items-center justify-center rounded-md border px-2 font-sans text-sm ${
                        p === page
                          ? "border-charcoal bg-charcoal text-parchment"
                          : "border-stone-200 bg-white text-charcoal hover:border-gold/50"
                      }`}
                    >
                      {p}
                    </Link>
                  ),
                )}
                <PageLink
                  disabled={page >= totalPages}
                  href={buildHref(pathname, searchParams, { page: String(page + 1) })}
                  label={copy.nextPage}
                />
              </nav>
            ) : null}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-[calc(var(--site-header-offset)+1rem)] lg:self-start">
            {spotlight ? <SpotlightCard post={spotlight} copy={copy} /> : null}
            {popular.length > 0 ? (
              <div className="rounded-xl border border-stone-200 bg-white/90 p-5">
                <p className="font-sans text-[10px] font-bold tracking-[0.18em] text-gold uppercase">{copy.popularTitle}</p>
                <ul className="mt-4 space-y-4">
                  {popular.map((post) => (
                    <li key={post.slug}>
                      <Link href={`/inspiration/${post.slug}`} className="group block">
                        <p className="font-sans text-[10px] text-charcoal/50">
                          #{categoryLabel(copy, post.categorySlug)} · {post.dateLabel}
                        </p>
                        <p className="mt-1 font-display text-base leading-snug text-charcoal group-hover:text-gold">
                          {post.title}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </div>
  );
}

function ArticleCard({ post, copy }: { post: InspirationPost; copy: InspirationPageCopy }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-sm transition hover:border-gold/35 hover:shadow-md">
      <Link href={`/inspiration/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-stone-200">
        <Image src={post.image} alt="" fill className="object-cover transition duration-500 hover:scale-[1.03]" sizes="(max-width: 640px) 100vw, 400px" />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link href={`/inspiration?category=${post.categorySlug}`} className="font-sans text-[10px] font-bold tracking-[0.14em] text-gold uppercase hover:text-charcoal">
            {categoryLabel(copy, post.categorySlug)}
          </Link>
          <span className="text-charcoal/30">·</span>
          <span className="font-sans text-[10px] text-charcoal/50">{post.dateLabel}</span>
        </div>
        <h2 className="font-display mt-2 text-xl leading-snug text-charcoal">
          <Link href={`/inspiration/${post.slug}`} className="hover:text-charcoal/80">
            {post.title}
          </Link>
        </h2>
        <p className="mt-2 line-clamp-3 flex-1 font-sans text-sm leading-relaxed text-charcoal/70">{post.excerpt}</p>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-stone-100 pt-3">
          <span className="font-sans text-xs text-charcoal/55">{post.author}</span>
          <Link
            href={`/inspiration/${post.slug}`}
            className="font-sans text-[10px] font-semibold tracking-[0.14em] text-charcoal uppercase hover:text-gold"
          >
            {copy.readMore} →
          </Link>
        </div>
      </div>
    </li>
  );
}

function SpotlightCard({ post, copy }: { post: InspirationPost; copy: InspirationPageCopy }) {
  return (
    <article className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
      <Link href={`/inspiration/${post.slug}`} className="relative block aspect-[4/3] bg-stone-200">
        <Image src={post.image} alt="" fill className="object-cover" sizes="320px" />
        <span className="absolute left-3 top-3 rounded-md bg-charcoal/85 px-2 py-1 font-sans text-[9px] font-bold tracking-wide text-gold uppercase">
          {copy.spotlightLabel}
        </span>
      </Link>
      <div className="p-5">
        <p className="font-sans text-[10px] font-bold tracking-[0.14em] text-gold uppercase">
          {categoryLabel(copy, post.categorySlug)}
        </p>
        <h3 className="mt-2 font-display text-lg leading-snug text-charcoal">
          <Link href={`/inspiration/${post.slug}`}>{post.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-3 font-sans text-sm text-charcoal/70">{post.excerpt}</p>
        <Link
          href={`/inspiration/${post.slug}`}
          className="mt-3 inline-block font-sans text-[10px] font-semibold tracking-[0.14em] text-charcoal uppercase hover:text-gold"
        >
          {copy.readMore} →
        </Link>
      </div>
    </article>
  );
}

function CategoryPill({ active, href, children }: { active: boolean; href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3.5 py-1.5 font-sans text-[10px] font-bold tracking-[0.1em] uppercase transition ${
        active
          ? "bg-charcoal text-parchment shadow-sm"
          : "border border-stone-200 bg-white text-charcoal/65 hover:border-gold/45 hover:text-charcoal"
      }`}
    >
      {children}
    </Link>
  );
}

function PageLink({ href, label, disabled }: { href: string; label: string; disabled: boolean }) {
  if (disabled) {
    return (
      <span className="rounded-md border border-stone-100 px-3 py-2 font-sans text-xs text-charcoal/30">{label}</span>
    );
  }
  return (
    <Link
      href={href}
      className="rounded-md border border-stone-200 bg-white px-3 py-2 font-sans text-xs font-semibold text-charcoal hover:border-gold/50"
    >
      {label}
    </Link>
  );
}

function buildHref(pathname: string, current: URLSearchParams, patch: Record<string, string | null>): string {
  const next = new URLSearchParams(current.toString());
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) next.delete(k);
    else next.set(k, v);
  }
  const qs = next.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function paginationRange(page: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items: (number | "…")[] = [1];
  if (page > 3) items.push("…");
  for (let p = Math.max(2, page - 1); p <= Math.min(total - 1, page + 1); p++) items.push(p);
  if (page < total - 2) items.push("…");
  items.push(total);
  return items;
}
