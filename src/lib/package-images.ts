import fs from "fs";
import path from "path";
import { normalizeImageUrl } from "@/lib/image-url";

export const PACKAGE_IMAGE_NONE = "none";

const EXTENSIONS = [".jpg", ".jpeg", ".webp", ".png"] as const;

export function journeysPublicDir(): string {
  return path.join(process.cwd(), "public", "journeys");
}

export function findLocalPackageImage(slug: string): { absolute: string; publicPath: string } | null {
  const dir = journeysPublicDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${slug}${ext}`);
    if (fs.existsSync(absolute)) {
      return { absolute, publicPath: `/journeys/${slug}${ext}` };
    }
  }
  return null;
}

export function deleteLocalPackageImages(slug: string): void {
  const dir = journeysPublicDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${slug}${ext}`);
    if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
  }
}

export function resolvePackageHeroImage(row: Record<string, string>): string | null {
  const raw = (row.hero_image_url ?? row.image_url ?? "").trim();
  if (raw.toLowerCase() === PACKAGE_IMAGE_NONE) return null;
  if (raw.toLowerCase() === "none") return null;
  if (raw.startsWith("/journeys/")) {
    const absolute = path.join(process.cwd(), "public", raw.replace(/^\//, ""));
    if (fs.existsSync(absolute)) return raw;
  }
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return normalizeImageUrl(raw);
  }
  const slug = row.slug ?? "";
  if (!raw && slug) {
    const local = findLocalPackageImage(slug);
    if (local) return local.publicPath;
  }
  if (!raw) return null;
  return normalizeImageUrl(raw);
}

export function extensionForUpload(mime: string): string | null {
  const map: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
  };
  return map[mime.toLowerCase()] ?? null;
}