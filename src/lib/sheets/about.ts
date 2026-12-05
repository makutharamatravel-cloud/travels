import "server-only";

import { connection } from "next/server";
import { studioGalleryItems } from "@/lib/about/studio-gallery";
import type { AboutPhoto, AboutPoint, AboutStore, AboutTag } from "@/lib/about/content-types";
import { deleteAboutUploads, isAboutUploadPath } from "@/lib/about/images";
import { ensureUniquePackageSlug, slugifyPackageTitle } from "@/lib/admin/package-slug";
import { getDictionary } from "@/i18n/get-dictionary";
import { ensureSpreadsheetTab } from "@/lib/sheets/ensure-tab";
import { getSheetRows } from "@/lib/sheets/rows";
import { writeTabRows } from "@/lib/sheets/sheet-crud";

export const ABOUT_POINTS_TAB = "about_points";
export const ABOUT_TAGS_TAB = "about_tags";
export const ABOUT_PHOTOS_TAB = "about_photos";
export const ABOUT_META_TAB = "about_meta";

const POINT_HEADERS = ["sort_order", "title", "body"] as const;
const TAG_HEADERS = ["slug", "label", "sort_order"] as const;
const PHOTO_HEADERS = ["id", "image_url", "caption", "tag_slug", "span", "sort_order"] as const;
const META_HEADERS = ["key", "value"] as const;

const POINT_COUNT = 3;

function text(value: string | undefined): string {
  return (value ?? "").trim();
}

function spanOf(value: string | undefined): 1 | 2 | 3 {
  if (value === "2") return 2;
  if (value === "3") return 3;
  return 1;
}

function padPoints(points: AboutPoint[]): AboutPoint[] {
  const next = points.slice(0, POINT_COUNT);
  while (next.length < POINT_COUNT) next.push({ title: "", body: "" });
  return next;
}

function seedStore(): AboutStore {
  const page = getDictionary("en").aboutPage;
  const tags: AboutTag[] = [
    { slug: "wayang", label: page.gallery.categories.wayang, sortOrder: 0 },
    { slug: "workshop", label: page.gallery.categories.workshop, sortOrder: 1 },
    { slug: "studio", label: page.gallery.categories.studio, sortOrder: 2 },
    { slug: "performance", label: page.gallery.categories.performance, sortOrder: 3 },
  ];
  const points = padPoints(
    page.sections.slice(0, POINT_COUNT).map((section) => ({
      title: section.title,
      body: section.body,
    })),
  );
  const photos: AboutPhoto[] = studioGalleryItems.map((item, index) => ({
    id: item.id,
    imageUrl: item.src,
    caption: item.alt.en,
    tagSlug: item.category,
    span: item.span ?? 1,
    sortOrder: index,
  }));
  return {
    points,
    galleryTitle: page.gallery.title,
    galleryIntro: page.gallery.intro,
    tags,
    photos,
  };
}

async function ensureAboutTabs(): Promise<void> {
  await ensureSpreadsheetTab(ABOUT_POINTS_TAB, POINT_HEADERS);
  await ensureSpreadsheetTab(ABOUT_TAGS_TAB, TAG_HEADERS);
  await ensureSpreadsheetTab(ABOUT_PHOTOS_TAB, PHOTO_HEADERS);
  await ensureSpreadsheetTab(ABOUT_META_TAB, META_HEADERS);
}

function writePoints(points: AboutPoint[]): Promise<void> {
  const rows = padPoints(points).map((point, index) => [String(index), point.title, point.body]);
  return writeTabRows(ABOUT_POINTS_TAB, [[...POINT_HEADERS], ...rows]);
}

function writeTags(tags: AboutTag[]): Promise<void> {
  const ordered = [...tags].sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
  return writeTabRows(
    ABOUT_TAGS_TAB,
    [[...TAG_HEADERS], ...ordered.map((tag) => [tag.slug, tag.label, String(tag.sortOrder)])],
  );
}

function writePhotos(photos: AboutPhoto[]): Promise<void> {
  const ordered = [...photos].sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
  return writeTabRows(
    ABOUT_PHOTOS_TAB,
    [
      [...PHOTO_HEADERS],
      ...ordered.map((photo) => [
        photo.id,
        photo.imageUrl,
        photo.caption,
        photo.tagSlug,
        String(photo.span),
        String(photo.sortOrder),
      ]),
    ],
  );
}

function writeMeta(title: string, intro: string): Promise<void> {
  return writeTabRows(ABOUT_META_TAB, [
    [...META_HEADERS],
    ["gallery_title", title],
    ["gallery_intro", intro],
  ]);
}

function parsePoints(rows: Record<string, string>[]): AboutPoint[] {
  return padPoints(
    rows
      .map((row) => ({
        sort: Number.parseInt(row.sort_order ?? "", 10),
        title: text(row.title),
        body: text(row.body),
      }))
      .sort((a, b) => (Number.isFinite(a.sort) ? a.sort : 0) - (Number.isFinite(b.sort) ? b.sort : 0))
      .map(({ title, body }) => ({ title, body })),
  );
}

function parseTags(rows: Record<string, string>[]): AboutTag[] {
  return rows
    .map((row, index) => {
      const slug = text(row.slug).toLowerCase();
      if (!slug || slug === "all") return null;
      const sort = Number.parseInt(row.sort_order ?? "", 10);
      return {
        slug,
        label: text(row.label) || slug,
        sortOrder: Number.isFinite(sort) ? sort : index,
      } satisfies AboutTag;
    })
    .filter((tag): tag is AboutTag => Boolean(tag))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
}

function parsePhotos(rows: Record<string, string>[]): AboutPhoto[] {
  return rows
    .map((row, index) => {
      const id = text(row.id);
      if (!id) return null;
      const sort = Number.parseInt(row.sort_order ?? "", 10);
      return {
        id,
        imageUrl: text(row.image_url),
        caption: text(row.caption),
        tagSlug: text(row.tag_slug),
        span: spanOf(row.span),
        sortOrder: Number.isFinite(sort) ? sort : index,
      } satisfies AboutPhoto;
    })
    .filter((photo): photo is AboutPhoto => Boolean(photo))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
}

export async function loadAboutStore(): Promise<AboutStore> {
  await connection();
  await ensureAboutTabs();
  const [pointRows, tagRows, photoRows, metaRows] = await Promise.all([
    getSheetRows(ABOUT_POINTS_TAB),
    getSheetRows(ABOUT_TAGS_TAB),
    getSheetRows(ABOUT_PHOTOS_TAB),
    getSheetRows(ABOUT_META_TAB),
  ]);

  if (pointRows.length === 0 && tagRows.length === 0 && photoRows.length === 0) {
    const seeded = seedStore();
    await writePoints(seeded.points);
    await writeTags(seeded.tags);
    await writePhotos(seeded.photos);
    await writeMeta(seeded.galleryTitle, seeded.galleryIntro);
    return seeded;
  }

  const meta = new Map(metaRows.map((row) => [text(row.key), text(row.value)]));
  const fallback = seedStore();
  let tags = parseTags(tagRows);
  if (tags.length === 0) {
    tags = fallback.tags;
    await writeTags(tags);
  }
  const galleryTitle = meta.has("gallery_title") ? (meta.get("gallery_title") ?? "") : fallback.galleryTitle;
  const galleryIntro = meta.has("gallery_intro") ? (meta.get("gallery_intro") ?? "") : fallback.galleryIntro;
  if (!meta.has("gallery_title") || !meta.has("gallery_intro")) {
    await writeMeta(galleryTitle, galleryIntro);
  }
  return {
    points: pointRows.length ? parsePoints(pointRows) : fallback.points,
    galleryTitle,
    galleryIntro,
    tags,
    photos: parsePhotos(photoRows),
  };
}

export async function getAboutPageContent(): Promise<AboutStore> {
  try {
    return await loadAboutStore();
  } catch {
    return seedStore();
  }
}

export async function saveAboutPoints(points: AboutPoint[]): Promise<AboutPoint[]> {
  await loadAboutStore();
  const next = padPoints(points.map((point) => ({ title: text(point.title), body: text(point.body) })));
  await writePoints(next);
  return next;
}

export async function saveAboutGalleryCopy(title: string, intro: string): Promise<{ galleryTitle: string; galleryIntro: string }> {
  await loadAboutStore();
  const galleryTitle = text(title);
  const galleryIntro = text(intro);
  await writeMeta(galleryTitle, galleryIntro);
  return { galleryTitle, galleryIntro };
}

function uniqueTagSlug(label: string, tags: AboutTag[], except?: string): string {
  const base = slugifyPackageTitle(label).replace(/^package$/, "tag");
  return ensureUniquePackageSlug(
    base === "package" ? "tag" : base,
    tags.map((tag) => tag.slug),
    except,
  );
}

export async function saveAboutTags(tags: AboutTag[]): Promise<{ tags: AboutTag[]; photos: AboutPhoto[] }> {
  const store = await loadAboutStore();
  const next: AboutTag[] = [];
  for (const tag of tags) {
    const label = text(tag.label);
    if (!label) continue;
    const wanted = text(tag.slug).toLowerCase();
    const slug =
      wanted && wanted !== "all" && !next.some((item) => item.slug === wanted)
        ? wanted
        : uniqueTagSlug(label, [...store.tags, ...next]);
    next.push({ slug, label, sortOrder: next.length });
  }
  if (next.length === 0) throw new Error("Minimal satu tag.");
  const removed = store.tags.filter((tag) => !next.some((item) => item.slug === tag.slug));
  const fallback = next[0]?.slug ?? "";
  const photos = store.photos.map((photo) =>
    removed.some((tag) => tag.slug === photo.tagSlug) ? { ...photo, tagSlug: fallback } : photo,
  );
  await writeTags(next);
  if (removed.length > 0) await writePhotos(photos);
  return { tags: next, photos: removed.length > 0 ? photos : store.photos };
}

export async function saveAboutPhoto(
  photo: AboutPhoto,
  newTagLabel?: string,
): Promise<{ photo: AboutPhoto; tags: AboutTag[]; photos: AboutPhoto[] }> {
  const store = await loadAboutStore();
  let tags = store.tags;
  let tagSlug = text(photo.tagSlug);
  const freshLabel = text(newTagLabel);
  if (freshLabel) {
    const existing = tags.find((tag) => tag.label.toLowerCase() === freshLabel.toLowerCase());
    if (existing) {
      tagSlug = existing.slug;
    } else {
      const created: AboutTag = {
        slug: uniqueTagSlug(freshLabel, tags),
        label: freshLabel,
        sortOrder: tags.length,
      };
      tags = [...tags, created];
      tagSlug = created.slug;
      await writeTags(tags);
    }
  }
  if (!tags.some((tag) => tag.slug === tagSlug)) {
    tagSlug = tags[0]?.slug ?? "";
  }

  const id = text(photo.id) || uniqueTagSlug(photo.caption || "foto", store.photos.map((item) => ({ slug: item.id, label: item.id, sortOrder: 0 })));
  const current = store.photos.find((item) => item.id === id);
  const saved: AboutPhoto = {
    id,
    imageUrl: text(photo.imageUrl) || current?.imageUrl || "",
    caption: text(photo.caption),
    tagSlug,
    span: photo.span === 2 || photo.span === 3 ? photo.span : current?.span ?? 1,
    sortOrder: current?.sortOrder ?? store.photos.length,
  };
  const photos = current
    ? store.photos.map((item) => (item.id === id ? saved : item))
    : [...store.photos, saved];
  await writePhotos(photos);
  return { photo: saved, tags, photos };
}

export async function deleteAboutPhoto(id: string): Promise<AboutPhoto[]> {
  const store = await loadAboutStore();
  const current = store.photos.find((photo) => photo.id === id);
  if (!current) throw new Error("Foto tidak ditemukan.");
  if (isAboutUploadPath(current.imageUrl)) deleteAboutUploads(id);
  const photos = store.photos
    .filter((photo) => photo.id !== id)
    .map((photo, index) => ({ ...photo, sortOrder: index }));
  await writePhotos(photos);
  return photos;
}

export async function reorderAboutPhotos(ids: string[]): Promise<AboutPhoto[]> {
  const store = await loadAboutStore();
  const byId = new Map(store.photos.map((photo) => [photo.id, photo]));
  const ordered: AboutPhoto[] = [];
  ids.forEach((id) => {
    const photo = byId.get(id);
    if (!photo) return;
    ordered.push({ ...photo, sortOrder: ordered.length });
    byId.delete(id);
  });
  for (const photo of byId.values()) ordered.push({ ...photo, sortOrder: ordered.length });
  await writePhotos(ordered);
  return ordered;
}

export async function setAboutPhotoImage(id: string, imageUrl: string): Promise<AboutPhoto> {
  const store = await loadAboutStore();
  const current = store.photos.find((photo) => photo.id === id);
  if (!current) throw new Error("Simpan foto dulu, baru unggah gambar.");
  const saved = { ...current, imageUrl };
  await writePhotos(store.photos.map((photo) => (photo.id === id ? saved : photo)));
  return saved;
}
