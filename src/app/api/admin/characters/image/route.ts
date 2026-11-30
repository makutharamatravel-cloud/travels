import fs from "fs";
import path from "path";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { upsertRowByKey } from "@/lib/sheets/sheet-crud";
import {
  WAYANG_IMAGE_NONE,
  deleteLocalWayangFiles,
  extensionForUpload,
  findLocalWayangFile,
  wayangPublicDir,
} from "@/lib/wayang-images";

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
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

  const dir = wayangPublicDir();
  fs.mkdirSync(dir, { recursive: true });
  deleteLocalWayangFiles(slug);

  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = `${slug}${ext}`;
  const absolute = path.join(dir, filename);
  fs.writeFileSync(absolute, buffer);

  const publicPath = `/wayang/${filename}`;
  await upsertRowByKey("characters", "slug", slug, {
    slug,
    image_url: publicPath,
  });

  return Response.json({ ok: true, image_url: publicPath });
}

/** Remove local files and mark character as no image (placeholder on site). */
export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const slug = new URL(request.url).searchParams.get("slug")?.trim();
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });

  deleteLocalWayangFiles(slug);
  await upsertRowByKey("characters", "slug", slug, {
    slug,
    image_url: WAYANG_IMAGE_NONE,
  });

  return Response.json({ ok: true });
}

/** Download the current image file (local upload only). */
export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const slug = new URL(request.url).searchParams.get("slug")?.trim();
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });

  const local = findLocalWayangFile(slug);
  if (!local) {
    return Response.json({ ok: false, error: "No local image for this character" }, { status: 404 });
  }

  const data = fs.readFileSync(local.absolute);
  const name = path.basename(local.absolute);
  return new Response(data, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${name}"`,
    },
  });
}