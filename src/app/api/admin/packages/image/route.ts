import fs from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin/session";
import {
  deleteLocalPackageImages,
  extensionForUpload,
  findLocalPackageImage,
  isSafePackageSlug,
  MAX_PACKAGE_IMAGES,
  PACKAGE_GALLERY_COLUMN,
  PACKAGE_IMAGE_NONE,
  resolvePackageGallery,
  resolvePackageHeroImage,
  unlinkPublicJourneyImage,
} from "@/lib/package-images";
import {
  deletePackageImageBlob,
  deletePackageImageBlobsForSlug,
  storePackageUpload,
} from "@/lib/package-image-blobs";
import { splitPipeList } from "@/lib/pipe-list";
import { upsertRowByKey } from "@/lib/sheets/sheet-crud";
import { getSheetRows } from "@/lib/sheets/rows";

const MAX_BYTES = 8 * 1024 * 1024;

function revalidatePackage(slug: string) {
  try {
    revalidatePath("/", "layout");
    revalidatePath("/journeys");
    revalidatePath(`/journeys/${slug}`);
  } catch (err) {
    console.error("[package-image] revalidate failed", err);
  }
}

function errorDetail(err: unknown): string {
  if (err && typeof err === "object" && "response" in err) {
    const message = (err as { response?: { data?: { error?: { message?: string } } } }).response?.data
      ?.error?.message;
    if (message) return message;
  }
  return err instanceof Error ? err.message : "";
}

async function packageRow(slug: string) {
  const rows = await getSheetRows("packages");
  return rows.find((row) => row.slug === slug);
}

function uploadFailure(err: unknown): Response {
  const text = errorDetail(err);
  console.error("[package-image] upload failed", text || err);
  const error = /quota|rate limit/i.test(text)
    ? "Google Sheets sedang sibuk. Coba lagi sebentar."
    : /exceeds grid limits/i.test(text)
      ? "Sheet foto penuh. Muat ulang halaman, lalu coba lagi."
      : "Upload gagal. Coba lagi.";
  return Response.json({ ok: false, error }, { status: 500 });
}

export async function POST(request: Request) {
  await connection();
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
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
    const used = (hasHero ? 1 : 0) + gallery.length;
    if (used >= MAX_PACKAGE_IMAGES) {
      return Response.json({ ok: false, error: `Maksimal ${MAX_PACKAGE_IMAGES} foto.` }, { status: 400 });
    }
    const publicPath = await storePackageUpload(slug, buffer, ext);
    const next = [...gallery, publicPath];
    await upsertRowByKey("packages", "slug", slug, {
      slug,
      [PACKAGE_GALLERY_COLUMN]: next.join("|"),
    });
    revalidatePackage(slug);
    return Response.json({ ok: true, url: publicPath, gallery_image_urls: next.join("|") });
  }

  const previousHero = (row?.hero_image_url ?? "").trim();
  const publicPath = await storePackageUpload(slug, buffer, ext);
  if (
    previousHero &&
    previousHero !== publicPath &&
    previousHero.startsWith("/journeys/uploads/") &&
    !gallery.includes(previousHero)
  ) {
    unlinkPublicJourneyImage(previousHero);
    await deletePackageImageBlob(previousHero);
  }
  await upsertRowByKey("packages", "slug", slug, {
    slug,
    hero_image_url: publicPath,
  });
  revalidatePackage(slug);

  return Response.json({ ok: true, hero_image_url: publicPath });
  } catch (err) {
    return uploadFailure(err);
  }
}

function imageKey(url: string): string {
  return (url.split("?")[0] ?? url).trim();
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { slug?: string; order?: unknown } | null;
  const slug = body?.slug?.trim() ?? "";
  if (!slug || !isSafePackageSlug(slug)) {
    return Response.json({ ok: false, error: "Slug paket tidak valid." }, { status: 400 });
  }
  if (!Array.isArray(body?.order) || body.order.some((item) => typeof item !== "string")) {
    return Response.json({ ok: false, error: "Urutan foto tidak valid." }, { status: 400 });
  }
  const order = body.order.map((item) => item.trim()).filter(Boolean);
  const row = await packageRow(slug);
  if (!row) return Response.json({ ok: false, error: "Paket tidak ditemukan." }, { status: 404 });
  const current = resolvePackageGallery(row).map(imageKey).sort();
  const next = order.map(imageKey).sort();
  const sameSet = current.length > 0 && current.length === next.length && current.every((item, index) => item === next[index]);
  if (!sameSet) {
    return Response.json({ ok: false, error: "Urutan foto tidak sesuai." }, { status: 400 });
  }
  const hero = order[0] ?? "";
  const gallery = order.slice(1).join("|");
  await upsertRowByKey("packages", "slug", slug, {
    slug,
    hero_image_url: hero,
    [PACKAGE_GALLERY_COLUMN]: gallery,
  });
  revalidatePackage(slug);
  return Response.json({ ok: true, hero_image_url: hero, gallery_image_urls: gallery });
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
    await deletePackageImageBlob(url);
    await upsertRowByKey("packages", "slug", slug, {
      slug,
      [PACKAGE_GALLERY_COLUMN]: next.join("|"),
    });
    revalidatePackage(slug);
    return Response.json({ ok: true, gallery_image_urls: next.join("|") });
  }

  deleteLocalPackageImages(slug);
  await deletePackageImageBlobsForSlug(slug);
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
