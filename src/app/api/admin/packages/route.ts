import { revalidatePath } from "next/cache";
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

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim();
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });
  if (isSafePackageSlug(slug)) {
    deleteLocalPackageImages(slug);
    await deletePackageImageBlobsForSlug(slug);
  }
  const removed = await deleteRowByKey("packages", "slug", slug);
  if (!removed) return Response.json({ ok: false, error: "Not found" }, { status: 404 });
  return Response.json({ ok: true });
}