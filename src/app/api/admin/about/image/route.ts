import fs from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import {
  aboutUploadDir,
  deleteAboutUploads,
  extensionForAboutUpload,
  isAboutUploadPath,
} from "@/lib/about/images";
import { resolvePublicImageFile } from "@/lib/inspiration/images";
import { loadAboutStore, setAboutPhotoImage } from "@/lib/sheets/about";

const MAX_BYTES = 8 * 1024 * 1024;

function refresh() {
  revalidatePath("/about");
  revalidatePath("/admin/about");
}

function contentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const form = await request.formData();
  const id = String(form.get("id") ?? "").trim();
  const file = form.get("file");
  if (!id || !(file instanceof File)) {
    return Response.json({ ok: false, error: "Pilih foto dan file gambar." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ ok: false, error: "Gambar terlalu besar (maks. 8MB)." }, { status: 400 });
  }
  const ext = extensionForAboutUpload(file.type);
  if (!ext) {
    return Response.json({ ok: false, error: "Pakai JPG, PNG, atau WebP." }, { status: 400 });
  }

  try {
    const store = await loadAboutStore();
    if (!store.photos.some((photo) => photo.id === id)) {
      return Response.json({ ok: false, error: "Simpan foto dulu, baru unggah gambar." }, { status: 400 });
    }
    const dir = aboutUploadDir();
    fs.mkdirSync(dir, { recursive: true });
    deleteAboutUploads(id);
    const safe = id.toLowerCase().replace(/[^a-z0-9-]/g, "");
    const filename = `${safe}${ext}`;
    fs.writeFileSync(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));
    const imageUrl = `/about/uploads/${filename}`;
    const photo = await setAboutPhotoImage(id, imageUrl);
    refresh();
    return Response.json({ ok: true, photo });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal mengunggah gambar.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!id) return Response.json({ ok: false, error: "Foto tidak ditemukan." }, { status: 400 });

  try {
    const store = await loadAboutStore();
    const current = store.photos.find((photo) => photo.id === id);
    if (!current) return Response.json({ ok: false, error: "Foto tidak ditemukan." }, { status: 404 });
    if (isAboutUploadPath(current.imageUrl)) deleteAboutUploads(id);
    const photo = await setAboutPhotoImage(id, "");
    refresh();
    return Response.json({ ok: true, photo });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menghapus gambar.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!id) return Response.json({ ok: false, error: "Foto tidak ditemukan." }, { status: 400 });

  try {
    const store = await loadAboutStore();
    const imageUrl = store.photos.find((photo) => photo.id === id)?.imageUrl ?? "";
    const absolute = resolvePublicImageFile(imageUrl);
    if (!absolute) return Response.json({ ok: false, error: "Gambar tidak ditemukan." }, { status: 404 });
    const data = fs.readFileSync(absolute);
    const filename = path.basename(absolute);
    return new Response(data, {
      headers: {
        "Content-Type": contentType(absolute),
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal mengunduh gambar.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}
