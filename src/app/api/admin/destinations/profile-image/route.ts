import fs from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import {
  deleteProfileSlotImages,
  destinationsPublicDir,
  findProfileSlotImage,
  profileImageSlotBase,
} from "@/lib/destination-images";
import { extensionForUpload } from "@/lib/package-images";

const MAX_BYTES = 8 * 1024 * 1024;

function revalidateCity(slug: string) {
  try {
    revalidatePath("/destination");
    revalidatePath(`/destination/${slug}`);
  } catch {
    /* non-fatal */
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const form = await request.formData();
    const slug = String(form.get("slug") ?? "").trim();
    const slot = String(form.get("slot") ?? "").trim();
    const file = form.get("file");
    const base = profileImageSlotBase(slug, slot);
    if (!base || !(file instanceof File)) {
      return Response.json({ ok: false, error: "Slug, slot, dan file wajib diisi." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return Response.json({ ok: false, error: "File terlalu besar (maks. 8MB)." }, { status: 400 });
    }

    const ext = extensionForUpload(file.type);
    if (!ext) {
      return Response.json({ ok: false, error: "Pakai JPG, PNG, atau WebP." }, { status: 400 });
    }

    const dir = destinationsPublicDir();
    fs.mkdirSync(dir, { recursive: true });
    deleteProfileSlotImages(slug, slot);

    const buffer = Buffer.from(await file.arrayBuffer());
    const filename = `${base}${ext}`;
    fs.writeFileSync(path.join(dir, filename), buffer);

    revalidateCity(slug);
    return Response.json({ ok: true, image_url: `/destinations/${filename}` });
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
    const url = new URL(request.url);
    const slug = url.searchParams.get("slug")?.trim() ?? "";
    const slot = url.searchParams.get("slot")?.trim() ?? "";
    if (!profileImageSlotBase(slug, slot)) {
      return Response.json({ ok: false, error: "Slug dan slot wajib diisi." }, { status: 400 });
    }

    deleteProfileSlotImages(slug, slot);
    revalidateCity(slug);
    return Response.json({ ok: true });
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
    const url = new URL(request.url);
    const slug = url.searchParams.get("slug")?.trim() ?? "";
    const slot = url.searchParams.get("slot")?.trim() ?? "";
    const found = findProfileSlotImage(slug, slot);
    if (!found) {
      return Response.json({ ok: false, error: "Foto tidak ditemukan." }, { status: 404 });
    }

    const data = fs.readFileSync(found.absolute);
    const filename = path.basename(found.absolute);
    return new Response(data, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Download gagal.";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
