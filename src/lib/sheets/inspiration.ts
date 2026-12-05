import "server-only";

import { connection } from "next/server";
import { getDictionary } from "@/i18n/get-dictionary";
import type { Locale } from "@/i18n/config";
import type {
  InspirationAdminPost,
  InspirationAdminTag,
  InspirationPageCopy,
  InspirationPost,
} from "@/lib/inspiration/types";
import { deleteInspirationUploads } from "@/lib/inspiration/images";
import { ensureSpreadsheetTab } from "@/lib/sheets/ensure-tab";
import { getSheetRows } from "@/lib/sheets/rows";
import { deleteRowByKey, upsertRowByKey, writeTabRows } from "@/lib/sheets/sheet-crud";
import { isSheetFlagOn, sheetBooleanCell } from "@/lib/sheets/sheet-flag";

export const INSPIRATION_POSTS_TAB = "inspiration_posts";
export const INSPIRATION_TAGS_TAB = "inspiration_tags";

const POST_HEADERS = [
  "slug",
  "title_en",
  "title_id",
  "excerpt_en",
  "excerpt_id",
  "body_en",
  "body_id",
  "category_slug",
  "author_en",
  "author_id",
  "date_label_en",
  "date_label_id",
  "image_url",
  "featured",
  "popular",
  "sort_order",
  "active",
] as const;

const TAG_HEADERS = ["slug", "label_en", "label_id", "sort_order"] as const;

/** Sidebar picks on the original page, so the first save keeps the same reads. */
const SEEDED_POPULAR = new Set([
  "kota-tua-walking",
  "jakarta-coffee",
  "monas-first-visit",
  "istiqlal-etiquette",
]);

export type { InspirationAdminPost, InspirationAdminTag };

const DEFAULT_TAGS: InspirationAdminTag[] = [
  { slug: "culinary", label: "Culinary & food", sortOrder: 0 },
  { slug: "culture", label: "Culture & authentic activity", sortOrder: 1 },
  { slug: "nature", label: "Nature & outdoor", sortOrder: 2 },
  { slug: "history", label: "History & shopping", sortOrder: 3 },
];

function firstText(...values: Array<string | undefined>): string {
  for (const value of values) {
    const text = (value ?? "").trim();
    if (text) return text;
  }
  return "";
}

function flag(on: boolean): string {
  return sheetBooleanCell(on ? "true" : "false");
}

function postToRow(post: InspirationAdminPost): string[] {
  return [
    post.slug,
    post.title,
    post.title,
    post.excerpt,
    post.excerpt,
    post.body,
    post.body,
    post.categorySlug,
    post.author,
    post.author,
    post.dateLabel,
    post.dateLabel,
    post.imageUrl,
    flag(post.featured),
    flag(post.popular),
    String(post.sortOrder),
    flag(post.active),
  ];
}

function tagToRow(tag: InspirationAdminTag): string[] {
  return [tag.slug, tag.label, tag.label, String(tag.sortOrder)];
}

function parsePost(row: Record<string, string>, index: number): InspirationAdminPost | null {
  const slug = (row.slug ?? "").trim();
  if (!slug) return null;
  const sort = Number.parseInt(row.sort_order ?? "", 10);
  return {
    slug,
    title: firstText(row.title_en, row.title, row.title_id),
    excerpt: firstText(row.excerpt_en, row.excerpt, row.excerpt_id),
    body: firstText(row.body_en, row.body, row.body_id),
    categorySlug: row.category_slug || "culture",
    author: firstText(row.author_en, row.author, row.author_id),
    dateLabel: firstText(row.date_label_en, row.date_label, row.date_label_id),
    imageUrl: row.image_url ?? "",
    featured: isSheetFlagOn(row.featured, false),
    popular: isSheetFlagOn(row.popular, false),
    sortOrder: Number.isFinite(sort) ? sort : index,
    active: isSheetFlagOn(row.active, true),
  };
}

function parseTag(row: Record<string, string>, index: number): InspirationAdminTag | null {
  const slug = (row.slug ?? "").trim();
  if (!slug || slug === "all") return null;
  const sort = Number.parseInt(row.sort_order ?? "", 10);
  return {
    slug,
    label: firstText(row.label_en, row.label, row.label_id) || slug,
    sortOrder: Number.isFinite(sort) ? sort : index,
  };
}

function buildSeed(): { posts: InspirationAdminPost[]; tags: InspirationAdminTag[] } {
  const en = getDictionary("en").inspirationPage;
  const tags = en.categories.map((category, index) => ({
    slug: category.slug,
    label: category.label,
    sortOrder: index,
  }));
  const posts = en.posts.map((post, index) => ({
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    body: "",
    categorySlug: post.categorySlug,
    author: post.author,
    dateLabel: post.dateLabel,
    imageUrl: post.image,
    featured: "featured" in post && Boolean(post.featured),
    popular: SEEDED_POPULAR.has(post.slug),
    sortOrder: index,
    active: true,
  })) satisfies InspirationAdminPost[];
  return { posts, tags: tags.length > 0 ? tags : DEFAULT_TAGS };
}

async function ensureInspirationTabs(): Promise<void> {
  await ensureSpreadsheetTab(INSPIRATION_POSTS_TAB, POST_HEADERS);
  await ensureSpreadsheetTab(INSPIRATION_TAGS_TAB, TAG_HEADERS);
}

async function writePosts(posts: InspirationAdminPost[]): Promise<void> {
  const ordered = [...posts].sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
  await writeTabRows(INSPIRATION_POSTS_TAB, [[...POST_HEADERS], ...ordered.map(postToRow)]);
}

async function writeTags(tags: InspirationAdminTag[]): Promise<void> {
  const ordered = [...tags].sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
  await writeTabRows(INSPIRATION_TAGS_TAB, [[...TAG_HEADERS], ...ordered.map(tagToRow)]);
}

export async function loadInspirationStore(): Promise<{
  posts: InspirationAdminPost[];
  tags: InspirationAdminTag[];
}> {
  await connection();
  await ensureInspirationTabs();
  const postRows = await getSheetRows(INSPIRATION_POSTS_TAB);
  const tagRows = await getSheetRows(INSPIRATION_TAGS_TAB);
  if (postRows.length === 0 && tagRows.length === 0) {
    const seeded = buildSeed();
    await writePosts(seeded.posts);
    await writeTags(seeded.tags);
    return seeded;
  }

  const posts = postRows
    .map(parsePost)
    .filter((post): post is InspirationAdminPost => Boolean(post))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
  let tags = tagRows
    .map(parseTag)
    .filter((tag): tag is InspirationAdminTag => Boolean(tag))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
  if (tags.length === 0) {
    tags = DEFAULT_TAGS;
    await writeTags(tags);
  }
  return { posts, tags };
}

function toPublicPost(post: InspirationAdminPost): InspirationPost {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    body: post.body,
    categorySlug: post.categorySlug,
    author: post.author,
    dateLabel: post.dateLabel,
    image: post.imageUrl.trim() || "/hero/jakarta-poster.jpg",
    featured: post.featured,
    popular: post.popular,
  };
}

/** Public copy. Sheet content when it is available, otherwise the built-in articles. */
export async function getInspirationPageCopy(locale: Locale): Promise<InspirationPageCopy> {
  const dict = getDictionary(locale).inspirationPage;
  try {
    const store = await loadInspirationStore();
    const visible = store.posts.filter((post) => post.active);
    if (visible.length === 0) return dict;
    const categories = store.tags.map((tag) => ({
      slug: tag.slug,
      label: tag.label,
    }));
    return {
      ...dict,
      categories: categories.length > 0 ? categories : dict.categories,
      posts: visible.map((post) => toPublicPost(post)),
    };
  } catch {
    return dict;
  }
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function assertInspirationSlug(slug: string): string {
  const clean = slug.trim().toLowerCase();
  if (!SLUG_RE.test(clean) || clean.length > 80) {
    throw new Error("Alamat artikel hanya boleh huruf kecil, angka, dan tanda hubung.");
  }
  return clean;
}

export async function saveInspirationPost(post: InspirationAdminPost): Promise<InspirationAdminPost> {
  await ensureInspirationTabs();
  const slug = assertInspirationSlug(post.slug);
  const store = await loadInspirationStore();
  const tags = new Set(store.tags.map((tag) => tag.slug));
  if (!tags.has(post.categorySlug)) {
    throw new Error("Pilih salah satu tab untuk artikel ini.");
  }
  if (!post.title.trim()) {
    throw new Error("Isi judul artikel.");
  }
  const existing = store.posts.find((item) => item.slug === slug);
  const sortOrder = existing?.sortOrder ?? store.posts.reduce((max, item) => Math.max(max, item.sortOrder), -1) + 1;
  const next: InspirationAdminPost = {
    ...post,
    slug,
    sortOrder,
    imageUrl: post.imageUrl.trim() || existing?.imageUrl || "",
  };
  await upsertRowByKey(INSPIRATION_POSTS_TAB, "slug", slug, {
    slug,
    title_en: next.title,
    title_id: next.title,
    excerpt_en: next.excerpt,
    excerpt_id: next.excerpt,
    body_en: next.body,
    body_id: next.body,
    category_slug: next.categorySlug,
    author_en: next.author,
    author_id: next.author,
    date_label_en: next.dateLabel,
    date_label_id: next.dateLabel,
    image_url: next.imageUrl,
    featured: next.featured ? "true" : "false",
    popular: next.popular ? "true" : "false",
    sort_order: String(next.sortOrder),
    active: next.active ? "true" : "false",
  });
  return next;
}

export async function reorderInspirationPosts(slugs: string[]): Promise<void> {
  const store = await loadInspirationStore();
  const rank = new Map(slugs.map((slug, index) => [slug, index]));
  const posts = store.posts
    .map((post) => ({ ...post, sortOrder: rank.get(post.slug) ?? post.sortOrder + slugs.length }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  posts.forEach((post, index) => {
    post.sortOrder = index;
  });
  await writePosts(posts);
}

export async function deleteInspirationPost(slug: string): Promise<void> {
  const clean = assertInspirationSlug(slug);
  await deleteRowByKey(INSPIRATION_POSTS_TAB, "slug", clean);
  deleteInspirationUploads(clean);
}

export async function saveInspirationTags(tags: InspirationAdminTag[]): Promise<InspirationAdminTag[]> {
  await ensureInspirationTabs();
  if (tags.length === 0) throw new Error("Minimal satu tab.");
  const seen = new Set<string>();
  const next = tags.map((tag, index) => {
    const slug = assertInspirationSlug(tag.slug);
    if (seen.has(slug)) throw new Error("Ada tab yang sama.");
    seen.add(slug);
    const label = tag.label.trim();
    if (!label) throw new Error("Setiap tab perlu nama.");
    return { slug, label, sortOrder: index };
  });
  await writeTags(next);
  return next;
}

export async function setInspirationImage(slug: string, imageUrl: string): Promise<void> {
  const clean = assertInspirationSlug(slug);
  await ensureInspirationTabs();
  await upsertRowByKey(INSPIRATION_POSTS_TAB, "slug", clean, {
    slug: clean,
    image_url: imageUrl,
  });
}
