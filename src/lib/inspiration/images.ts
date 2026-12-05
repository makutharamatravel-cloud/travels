import fs from "fs";
import path from "path";

const EXTENSIONS = [".jpg", ".jpeg", ".webp", ".png"] as const;

const MIME_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export function inspirationUploadDir(): string {
  return path.join(process.cwd(), "public", "inspiration");
}

export function extensionForInspirationUpload(mime: string): string | null {
  return MIME_EXT[mime.toLowerCase()] ?? null;
}

function safeSlug(slug: string): string {
  return slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
}

export function deleteInspirationUploads(slug: string): void {
  const safe = safeSlug(slug);
  if (!safe) return;
  const dir = inspirationUploadDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${safe}${ext}`);
    if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
  }
}

/** Local file under `public/` for a site path like `/wayang/hanoman.jpg`. */
export function resolvePublicImageFile(publicPath: string): string | null {
  const clean = publicPath.trim();
  if (!clean.startsWith("/") || clean.includes("..") || clean.includes("\\")) return null;
  const root = path.resolve(process.cwd(), "public");
  const absolute = path.resolve(root, `.${clean}`);
  const relative = path.relative(root, absolute);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return null;
  if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) return null;
  return absolute;
}

export function isInspirationUploadPath(publicPath: string): boolean {
  return publicPath.trim().startsWith("/inspiration/");
}
