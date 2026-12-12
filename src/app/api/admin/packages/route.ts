import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { deletePackageImageBlobsForSlug } from "@/lib/package-image-blobs";
import { deleteLocalPackageImages, isSafePackageSlug } from "@/lib/package-images";
import { deleteRowByKey, upsertRowByKey } from "@/lib/sheets/sheet-crud";
import {
  compactPackagePageFields,
  validatePackagePageContent,
} from "@/lib/tours/package-page-content";

type PackageBody = Record<string, string>;

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as PackageBody & { previous_slug?: string };
  const slug = (body.slug ?? "").trim();
  if (!slug) return Response.json({ ok: false, error: "slug is required" }, { status: 400 });

  const previous = (body.previous_slug ?? "").trim();
  if (previous && previous !== slug) {
    await deleteRowByKey("packages", "slug", previous);
  }

  const { previous_slug: _prev, ...rest } = body;
  const editingPage = "stops_json" in body || "faq_json" in body || "excludes_en" in body;
  const pageFields = editingPage ? compactPackagePageFields(rest) : {};
  const pageError = editingPage ? validatePackagePageContent({ ...rest, ...pageFields }) : null;
  if (pageError) return Response.json({ ok: false, error: pageError }, { status: 400 });
  await upsertRowByKey("packages", "slug", slug, {
    ...rest,
    ...pageFields,
    slug,
    active: body.active ?? "true",
  });
  revalidatePath("/", "layout");
  revalidatePath("/journeys");
  return Response.json({ ok: true });
}

export async function PATCH(request: Request) {
  return POST(request);
}

function sheetErrorText(err: unknown): string {
  if (err && typeof err === "object" && "response" in err) {
    const message = (err as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error
      ?.message;
    if (message) return message;
  }
  return err instanceof Error ? err.message : "";
}

function revalidatePackages(slug: string) {
  try {
    revalidatePath("/", "layout");
    revalidatePath("/journeys");
    revalidatePath(`/journeys/${slug}`);
    revalidatePath("/admin/content/packages");
  } catch (err) {
    console.error("[packages] revalidate failed", err);
  }
}

export async function DELETE(request: Request) {
  await connection();
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const slug = new URL(request.url).searchParams.get("slug")?.trim();
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });

  try {
    const removed = await deleteRowByKey("packages", "slug", slug);
    if (!removed) return Response.json({ ok: false, error: "Paket tidak ditemukan." }, { status: 404 });

    if (isSafePackageSlug(slug)) {
      try {
        deleteLocalPackageImages(slug);
      } catch (err) {
        console.error("[packages] local image delete failed", err);
      }
      try {
        await deletePackageImageBlobsForSlug(slug);
      } catch (err) {
        console.error("[packages] blob delete failed", err);
      }
    }
    try {
      await deleteRowByKey("package_price_tiers", "package_slug", slug);
    } catch (err) {
      console.error("[packages] tier delete failed", err);
    }
    try {
      await deleteRowByKey("availability", "package_slug", slug);
    } catch (err) {
      console.error("[packages] availability delete failed", err);
    }
    revalidatePackages(slug);
    return Response.json({ ok: true });
  } catch (err) {
    const text = sheetErrorText(err);
    console.error("[packages] delete failed", text || err);
    const error = /quota|rate limit/i.test(text)
      ? "Google Sheets sedang sibuk. Coba lagi sebentar."
      : "Gagal menghapus paket.";
    return Response.json({ ok: false, error }, { status: 500 });
  }
}