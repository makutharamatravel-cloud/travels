import fs from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import {
  deleteLocalDestinationImages,
  DESTINATION_IMAGE_NONE,
  destinationsPublicDir,
  extensionForUpload,
} from "@/lib/destination-images";
import { ensureDestinationsTab } from "@/lib/sheets/ensure-tab";
import { upsertRowByKey } from "@/lib/sheets/sheet-crud";

/** Admin upload — local `public/destinations/`; Sheet sync best-effort. */
const MAX_BYTES = 8 * 1024 * 1024;

async function syncImageUrlToSheet(slug: string, imageUrl: string): Promise<string | null> {
  try {
    await ensureDestinationsTab();
    await upsertRowByKey("destinations", "slug", slug, {
      slug,
      image_url: imageUrl,
    });
    return null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return msg;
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
      return Response.json({ ok: false, error: "File too large (max 8MB)" }, { status: 400 });
    }

    const ext = extensionForUpload(file.type);
    if (!ext) {
      return Response.json({ ok: false, error: "Use JPG, PNG, or WebP" }, { status: 400 });
    }

    const dir = destinationsPublicDir();
    fs.mkdirSync(dir, { recursive: true });
    deleteLocalDestinationImages(slug);

    const buffer = Buffer.from(await file.arrayBuffer());
    const filename = `${slug}${ext}`;
    fs.writeFileSync(path.join(dir, filename), buffer);

    const publicPath = `/destinations/${filename}`;
    const sheetWarning = await syncImageUrlToSheet(slug, publicPath);

    try {
      revalidatePath("/", "layout");
    } catch {
      /* non-fatal */
    }

    return Response.json({
      ok: true,
      image_url: publicPath,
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
    if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });

    deleteLocalDestinationImages(slug);
    const sheetWarning = await syncImageUrlToSheet(slug, DESTINATION_IMAGE_NONE);

    try {
      revalidatePath("/", "layout");
    } catch {
      /* non-fatal */
    }

    return Response.json({ ok: true, sheetWarning: sheetWarning ?? undefined });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menghapus foto.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    const slug = new URL(request.url).searchParams.get("slug")?.trim();
    if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });

    const dir = destinationsPublicDir();
    for (const ext of [".jpg", ".jpeg", ".webp", ".png"]) {
      const absolute = path.join(dir, `${slug}${ext}`);
      if (fs.existsSync(absolute)) {
        const data = fs.readFileSync(absolute);
        return new Response(data, {
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Disposition": `attachment; filename="${slug}${ext}"`,
          },
        });
      }
    }

    return Response.json({ ok: false, error: "No local image" }, { status: 404 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Download gagal.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}