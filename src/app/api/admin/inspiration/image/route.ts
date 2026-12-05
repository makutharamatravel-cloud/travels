import fs from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import {
  deleteInspirationUploads,
  extensionForInspirationUpload,
  inspirationUploadDir,
  isInspirationUploadPath,
  resolvePublicImageFile,
} from "@/lib/inspiration/images";
import { loadInspirationStore, setInspirationImage } from "@/lib/sheets/inspiration";

const MAX_BYTES = 8 * 1024 * 1024;

function refresh(slug: string) {
  revalidatePath("/inspiration");
  revalidatePath(`/inspiration/${slug}`);
  revalidatePath("/journeys", "layout");
  revalidatePath("/admin/inspiration");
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
  const slug = String(form.get("slug") ?? "").trim();
  const file = form.get("file");
  if (!slug || !(file instanceof File)) {
    return Response.json({ ok: false, error: "Pilih artikel dan file gambar." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ ok: false, error: "Gambar terlalu besar (maks. 8MB)." }, { status: 400 });
  }
  const ext = extensionForInspirationUpload(file.type);
  if (!ext) {
    return Response.json({ ok: false, error: "Pakai JPG, PNG, atau WebP." }, { status: 400 });
  }

  try {
    const store = await loadInspirationStore();
    if (!store.posts.some((post) => post.slug === slug)) {
      return Response.json({ ok: false, error: "Simpan artikel dulu, baru unggah gambar." }, { status: 400 });
    }

    const dir = inspirationUploadDir();
    fs.mkdirSync(dir, { recursive: true });
    deleteInspirationUploads(slug);
    const filename = `${slug}${ext}`;
    fs.writeFileSync(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));
    const imageUrl = `/inspiration/${filename}`;
    await setInspirationImage(slug, imageUrl);
    refresh(slug);
    return Response.json({ ok: true, imageUrl });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal mengunggah gambar.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
  if (!slug) return Response.json({ ok: false, error: "Artikel tidak ditemukan." }, { status: 400 });

  try {
    const store = await loadInspirationStore();
    const current = store.posts.find((post) => post.slug === slug)?.imageUrl ?? "";
    if (isInspirationUploadPath(current)) deleteInspirationUploads(slug);
    await setInspirationImage(slug, "");
    refresh(slug);
    return Response.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menghapus gambar.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
  if (!slug) return Response.json({ ok: false, error: "Artikel tidak ditemukan." }, { status: 400 });

  try {
    const store = await loadInspirationStore();
    const imageUrl = store.posts.find((post) => post.slug === slug)?.imageUrl ?? "";
    const absolute = resolvePublicImageFile(imageUrl);
    if (!absolute) {
      return Response.json({ ok: false, error: "Gambar ini tidak ada di server." }, { status: 404 });
    }
    const data = fs.readFileSync(absolute);
    const name = path.basename(absolute);
    return new Response(data, {
      headers: {
        "Content-Type": contentType(absolute),
        "Content-Disposition": `attachment; filename="${name}"`,
      },
    });
  } catch {
    return Response.json({ ok: false, error: "Gagal mengunduh gambar." }, { status: 400 });
  }
}
