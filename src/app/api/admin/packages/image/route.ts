import fs from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import {
  deleteLocalPackageImages,
  extensionForUpload,
  findLocalPackageImage,
  isSafePackageSlug,
  MAX_PACKAGE_IMAGES,
  PACKAGE_GALLERY_COLUMN,
  PACKAGE_IMAGE_NONE,
  resolvePackageHeroImage,
  unlinkPublicJourneyImage,
  writePackageUpload,
} from "@/lib/package-images";
import { splitPipeList } from "@/lib/pipe-list";
import { upsertRowByKey } from "@/lib/sheets/sheet-crud";
import { getSheetRows } from "@/lib/sheets/rows";

const MAX_BYTES = 8 * 1024 * 1024;

function revalidatePackage(slug: string) {
  revalidatePath("/", "layout");
  revalidatePath("/journeys");
  revalidatePath(`/journeys/${slug}`);
}

async function packageRow(slug: string) {
  const rows = await getSheetRows("packages");
  return rows.find((row) => row.slug === slug);
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const form = await request.formData();
  const slug = String(form.get("slug") ?? "").trim();
  const file = form.get("file");
  const role = String(form.get("role") ?? "hero").trim();
  if (!slug || !(file instanceof File)) {
    return Response.json({ ok: false, error: "slug and file required" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ ok: false, error: "File too large (max 8MB)" }, { status: 400 });
  }

  if (!isSafePackageSlug(slug)) {
    return Response.json({ ok: false, error: "Slug paket tidak valid." }, { status: 400 });
  }

  const ext = extensionForUpload(file.type);
  if (!ext) {
    return Response.json({ ok: false, error: "Use JPG, PNG, or WebP" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const row = await packageRow(slug);
  const gallery = splitPipeList(row?.[PACKAGE_GALLERY_COLUMN] ?? "");

  if (role === "gallery") {
    const hasHero = Boolean(row && resolvePackageHeroImage(row));
    if (!hasHero) {
      return Response.json({ ok: false, error: "Upload foto utama dulu." }, { status: 400 });
    }
    if (1 + gallery.length >= MAX_PACKAGE_IMAGES) {
      return Response.json({ ok: false, error: `Maksimal ${MAX_PACKAGE_IMAGES} foto.` }, { status: 400 });
    }
    const publicPath = writePackageUpload(slug, buffer, ext);
    const next = [...gallery, publicPath];
    await upsertRowByKey("packages", "slug", slug, {
      slug,
      [PACKAGE_GALLERY_COLUMN]: next.join("|"),
    });
    revalidatePackage(slug);
    return Response.json({ ok: true, url: publicPath, gallery_image_urls: next.join("|") });
  }

  const previousHero = (row?.hero_image_url ?? "").trim();
  const publicPath = writePackageUpload(slug, buffer, ext);
  if (
    previousHero &&
    previousHero !== publicPath &&
    previousHero.startsWith("/journeys/uploads/") &&
    !gallery.includes(previousHero)
  ) {
    unlinkPublicJourneyImage(previousHero);
  }
  await upsertRowByKey("packages", "slug", slug, {
    slug,
    hero_image_url: publicPath,
  });
  revalidatePackage(slug);

  return Response.json({ ok: true, hero_image_url: publicPath });
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const params = new URL(request.url).searchParams;
  const slug = params.get("slug")?.trim();
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });
  if (!isSafePackageSlug(slug)) {
    return Response.json({ ok: false, error: "Slug paket tidak valid." }, { status: 400 });
  }

  if (params.get("role") === "gallery") {
    const url = params.get("url")?.trim();
    if (!url) return Response.json({ ok: false, error: "url required" }, { status: 400 });
    const row = await packageRow(slug);
    const next = splitPipeList(row?.[PACKAGE_GALLERY_COLUMN] ?? "").filter((item) => item !== url);
    unlinkPublicJourneyImage(url);
    await upsertRowByKey("packages", "slug", slug, {
      slug,
      [PACKAGE_GALLERY_COLUMN]: next.join("|"),
    });
    revalidatePackage(slug);
    return Response.json({ ok: true, gallery_image_urls: next.join("|") });
  }

  deleteLocalPackageImages(slug);
  await upsertRowByKey("packages", "slug", slug, {
    slug,
    hero_image_url: PACKAGE_IMAGE_NONE,
    [PACKAGE_GALLERY_COLUMN]: "",
  });
  revalidatePackage(slug);

  return Response.json({ ok: true });
}

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const slug = new URL(request.url).searchParams.get("slug")?.trim();
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });

  const local = findLocalPackageImage(slug);
  if (local) {
    const data = fs.readFileSync(local.absolute);
    const filename = path.basename(local.absolute);
    return new Response(data, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  return Response.json({ ok: false, error: "No local image" }, { status: 404 });
}
