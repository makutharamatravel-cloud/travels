import fs from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { destinationsPublicDir } from "@/lib/destination-images";
import {
  deleteLocalDestinationHeroVideos,
  DESTINATION_HERO_VIDEO_NONE,
  findLocalDestinationHeroVideo,
  heroVideoFilename,
  heroVideoPublicPath,
  videoExtensionForUpload,
} from "@/lib/destination-hero-media";
import { ensureDestinationsTab } from "@/lib/sheets/ensure-tab";
import { upsertRowByKey } from "@/lib/sheets/sheet-crud";

const MAX_BYTES = 28 * 1024 * 1024;

async function syncHeroVideoToSheet(slug: string, heroVideoUrl: string): Promise<string | null> {
  try {
    await ensureDestinationsTab();
    await upsertRowByKey("destinations", "slug", slug, {
      slug,
      hero_video_url: heroVideoUrl,
    });
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const form = await request.formData();
    const slug = String(form.get("slug") ?? "").trim();
    const file = form.get("file");
    if (!slug || !(file instanceof File)) {
      return Response.json({ ok: false, error: "slug and file required" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return Response.json({ ok: false, error: "File too large (max 28MB)" }, { status: 400 });
    }

    const ext = videoExtensionForUpload(file.type);
    if (!ext) {
      return Response.json({ ok: false, error: "Use MP4 or WebM" }, { status: 400 });
    }

    const dir = destinationsPublicDir();
    fs.mkdirSync(dir, { recursive: true });
    deleteLocalDestinationHeroVideos(slug);

    const buffer = Buffer.from(await file.arrayBuffer());
    const filename = heroVideoFilename(slug, ext);
    fs.writeFileSync(path.join(dir, filename), buffer);

    const publicPath = heroVideoPublicPath(slug, ext);
    const sheetWarning = await syncHeroVideoToSheet(slug, publicPath);

    try {
      revalidatePath("/", "layout");
      revalidatePath(`/destination/${slug}`, "page");
    } catch {
      /* non-fatal */
    }

    return Response.json({
      ok: true,
      hero_video_url: publicPath,
      sheetWarning: sheetWarning ?? undefined,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload gagal.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const slug = new URL(request.url).searchParams.get("slug")?.trim();
    if (!slug) {
      return Response.json({ ok: false, error: "slug required" }, { status: 400 });
    }

    deleteLocalDestinationHeroVideos(slug);
    const sheetWarning = await syncHeroVideoToSheet(slug, DESTINATION_HERO_VIDEO_NONE);

    try {
      revalidatePath("/", "layout");
      revalidatePath(`/destination/${slug}`, "page");
    } catch {
      /* non-fatal */
    }

    const stillLocal = findLocalDestinationHeroVideo(slug);
    return Response.json({
      ok: true,
      hero_video_url: stillLocal?.publicPath ?? DESTINATION_HERO_VIDEO_NONE,
      sheetWarning: sheetWarning ?? undefined,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menghapus video.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}