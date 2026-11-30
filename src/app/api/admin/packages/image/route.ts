import fs from "fs";
import path from "path";
import { isAdminAuthenticated } from "@/lib/admin/session";
import {
  deleteLocalPackageImages,
  extensionForUpload,
  journeysPublicDir,
  PACKAGE_IMAGE_NONE,
} from "@/lib/package-images";
import { upsertRowByKey } from "@/lib/sheets/sheet-crud";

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

  const dir = journeysPublicDir();
  fs.mkdirSync(dir, { recursive: true });
  deleteLocalPackageImages(slug);

  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = `${slug}${ext}`;
  fs.writeFileSync(path.join(dir, filename), buffer);

  const publicPath = `/journeys/${filename}`;
  await upsertRowByKey("packages", "slug", slug, {
    slug,
    hero_image_url: publicPath,
  });

  return Response.json({ ok: true, hero_image_url: publicPath });
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const slug = new URL(request.url).searchParams.get("slug")?.trim();
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });

  deleteLocalPackageImages(slug);
  await upsertRowByKey("packages", "slug", slug, {
    slug,
    hero_image_url: PACKAGE_IMAGE_NONE,
  });

  return Response.json({ ok: true });
}

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const slug = new URL(request.url).searchParams.get("slug")?.trim();
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });

  const dir = journeysPublicDir();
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
}