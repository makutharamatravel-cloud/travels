import fs from "fs";
import path from "path";

const EXTENSIONS = [".jpg", ".jpeg", ".webp", ".png"] as const;

const MIME_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export function aboutUploadDir(): string {
  return path.join(process.cwd(), "public", "about", "uploads");
}

export function extensionForAboutUpload(mime: string): string | null {
  return MIME_EXT[mime.toLowerCase()] ?? null;
}

function safeId(id: string): string {
  return id.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
}

export function deleteAboutUploads(id: string): void {
  const safe = safeId(id);
  if (!safe) return;
  const dir = aboutUploadDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${safe}${ext}`);
    if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
  }
}

export function isAboutUploadPath(publicPath: string): boolean {
  return publicPath.trim().startsWith("/about/uploads/");
}
