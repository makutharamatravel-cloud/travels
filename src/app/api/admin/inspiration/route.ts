import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import type { InspirationAdminPost, InspirationAdminTag } from "@/lib/inspiration/types";
import {
  deleteInspirationPost,
  reorderInspirationPosts,
  saveInspirationPost,
  saveInspirationTags,
} from "@/lib/sheets/inspiration";

function refreshInspiration(slug?: string) {
  revalidatePath("/inspiration");
  if (slug) revalidatePath(`/inspiration/${slug}`);
  revalidatePath("/journeys", "layout");
  revalidatePath("/admin/inspiration");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  return value as Record<string, unknown>;
}

function text(row: Record<string, unknown>, key: string): string {
  return typeof row[key] === "string" ? row[key] : "";
}

function readPost(value: unknown): InspirationAdminPost {
  const row = asRecord(value);
  if (!row) throw new Error("Data artikel tidak lengkap.");
  return {
    slug: text(row, "slug"),
    title: text(row, "title"),
    excerpt: text(row, "excerpt"),
    body: text(row, "body"),
    categorySlug: text(row, "categorySlug"),
    author: text(row, "author"),
    dateLabel: text(row, "dateLabel"),
    imageUrl: text(row, "imageUrl"),
    featured: row.featured === true,
    popular: row.popular === true,
    active: row.active !== false,
    sortOrder: 0,
  };
}

function readTags(value: unknown): InspirationAdminTag[] {
  if (!Array.isArray(value)) throw new Error("Data tab tidak lengkap.");
  return value.map((item, index) => {
    const row = asRecord(item);
    if (!row) throw new Error("Data tab tidak lengkap.");
    return {
      slug: text(row, "slug"),
      label: text(row, "label"),
      sortOrder: index,
    };
  });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = asRecord(await request.json());
    const action = body ? text(body, "action") : "";

    if (action === "save-post") {
      const post = await saveInspirationPost(readPost(body?.post));
      refreshInspiration(post.slug);
      return Response.json({ ok: true, post });
    }

    if (action === "delete-post") {
      const slug = text(body ?? {}, "slug");
      await deleteInspirationPost(slug);
      refreshInspiration(slug);
      return Response.json({ ok: true });
    }

    if (action === "reorder-posts") {
      const slugs = Array.isArray(body?.slugs) ? body.slugs.filter((item): item is string => typeof item === "string") : [];
      if (slugs.length === 0) throw new Error("Urutan artikel kosong.");
      await reorderInspirationPosts(slugs);
      refreshInspiration();
      return Response.json({ ok: true });
    }

    if (action === "save-tags") {
      const tags = await saveInspirationTags(readTags(body?.tags));
      refreshInspiration();
      return Response.json({ ok: true, tags });
    }

    return Response.json({ ok: false, error: "Permintaan tidak dikenali." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menyimpan.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}
