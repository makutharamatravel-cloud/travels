import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import type { AboutPhoto, AboutPoint, AboutTag } from "@/lib/about/content-types";
import {
  deleteAboutPhoto,
  reorderAboutPhotos,
  saveAboutGalleryCopy,
  saveAboutPhoto,
  saveAboutPoints,
  saveAboutTags,
} from "@/lib/sheets/about";

function refreshAbout() {
  revalidatePath("/about");
  revalidatePath("/admin/about");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  return value as Record<string, unknown>;
}

function text(row: Record<string, unknown>, key: string): string {
  return typeof row[key] === "string" ? row[key] : "";
}

function readPoints(value: unknown): AboutPoint[] {
  if (!Array.isArray(value)) throw new Error("Tiga poin belum lengkap.");
  return value.slice(0, 3).map((item) => {
    const row = asRecord(item);
    if (!row) throw new Error("Tiga poin belum lengkap.");
    return { title: text(row, "title"), body: text(row, "body") };
  });
}

function readTags(value: unknown): AboutTag[] {
  if (!Array.isArray(value)) throw new Error("Data tag belum lengkap.");
  return value.map((item, index) => {
    const row = asRecord(item);
    if (!row) throw new Error("Data tag belum lengkap.");
    return { slug: text(row, "slug"), label: text(row, "label"), sortOrder: index };
  });
}

function readPhoto(value: unknown): AboutPhoto {
  const row = asRecord(value);
  if (!row) throw new Error("Data foto belum lengkap.");
  const span = row.span === 2 || row.span === 3 ? row.span : 1;
  return {
    id: text(row, "id"),
    imageUrl: text(row, "imageUrl"),
    caption: text(row, "caption"),
    tagSlug: text(row, "tagSlug"),
    span,
    sortOrder: 0,
  };
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = asRecord(await request.json());
    const action = body ? text(body, "action") : "";

    if (action === "save-points") {
      const points = await saveAboutPoints(readPoints(body?.points));
      refreshAbout();
      return Response.json({ ok: true, points });
    }

    if (action === "save-gallery-copy") {
      const copy = await saveAboutGalleryCopy(text(body ?? {}, "galleryTitle"), text(body ?? {}, "galleryIntro"));
      refreshAbout();
      return Response.json({ ok: true, ...copy });
    }

    if (action === "save-tags") {
      const saved = await saveAboutTags(readTags(body?.tags));
      refreshAbout();
      return Response.json({ ok: true, ...saved });
    }

    if (action === "save-photo") {
      const saved = await saveAboutPhoto(readPhoto(body?.photo), text(body ?? {}, "newTagLabel"));
      refreshAbout();
      return Response.json({ ok: true, ...saved });
    }

    if (action === "delete-photo") {
      const photos = await deleteAboutPhoto(text(body ?? {}, "id"));
      refreshAbout();
      return Response.json({ ok: true, photos });
    }

    if (action === "reorder-photos") {
      const ids = Array.isArray(body?.ids) ? body.ids.filter((id): id is string => typeof id === "string") : [];
      const photos = await reorderAboutPhotos(ids);
      refreshAbout();
      return Response.json({ ok: true, photos });
    }

    return Response.json({ ok: false, error: "Aksi tidak dikenal." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menyimpan.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}
