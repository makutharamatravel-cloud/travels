import fs from "fs";
import path from "path";

export const WAYANG_IMAGE_NONE = "none";

const EXTENSIONS = [".jpg", ".jpeg", ".webp", ".png"] as const;

export function wayangPublicDir(): string {
  return path.join(process.cwd(), "public", "wayang");
}

export function findLocalWayangFile(slug: string): { absolute: string; publicPath: string } | null {
  const dir = wayangPublicDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${slug}${ext}`);
    if (fs.existsSync(absolute)) {
      return { absolute, publicPath: `/wayang/${slug}${ext}` };
    }
  }
  return null;
}

export function deleteLocalWayangFiles(slug: string): void {
  const dir = wayangPublicDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${slug}${ext}`);
    if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
  }
}

export function resolveWayangImageForRow(row: Record<string, string>): {
  previewUrl: string | null;
  excluded: boolean;
  source: "none" | "url" | "local" | "missing";
} {
  const raw = (row.image_url ?? row.image ?? "").trim();
  if (raw.toLowerCase() === WAYANG_IMAGE_NONE) {
    return { previewUrl: null, excluded: true, source: "none" };
  }
  if (raw.startsWith("/wayang/")) {
    const absolute = path.join(process.cwd(), "public", raw.replace(/^\//, ""));
    if (fs.existsSync(absolute)) {
      return { previewUrl: raw, excluded: false, source: "url" };
    }
  }
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return { previewUrl: raw, excluded: false, source: "url" };
  }
  const slug = row.slug ?? "";
  const local = slug ? findLocalWayangFile(slug) : null;
  if (local) {
    return { previewUrl: local.publicPath, excluded: false, source: "local" };
  }
  return { previewUrl: null, excluded: false, source: "missing" };
}

const MIME_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export function extensionForUpload(mime: string): string | null {
  return MIME_EXT[mime.toLowerCase()] ?? null;
}