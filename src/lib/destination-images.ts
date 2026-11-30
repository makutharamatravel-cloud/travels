import fs from "fs";
import path from "path";
import { normalizeImageUrl } from "@/lib/image-url";

export const DESTINATION_IMAGE_NONE = "none";

const EXTENSIONS = [".jpg", ".jpeg", ".webp", ".png"] as const;

export function destinationsPublicDir(): string {
  return path.join(process.cwd(), "public", "destinations");
}

export function findLocalDestinationImage(slug: string): { absolute: string; publicPath: string } | null {
  const dir = destinationsPublicDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${slug}${ext}`);
    if (fs.existsSync(absolute)) {
      return { absolute, publicPath: `/destinations/${slug}${ext}` };
    }
  }
  return null;
}

export function deleteLocalDestinationImages(slug: string): void {
  const dir = destinationsPublicDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${slug}${ext}`);
    if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
  }
}

export function resolveDestinationImage(row: Record<string, string>): string | null {
  const raw = (row.image_url ?? "").trim();
  if (!raw || raw.toLowerCase() === DESTINATION_IMAGE_NONE) {
    const slug = row.slug?.trim();
    if (slug) {
      const local = findLocalDestinationImage(slug);
      if (local) return local.publicPath;
    }
    return null;
  }
  if (raw.startsWith("/destinations/")) {
    const absolute = path.join(process.cwd(), "public", raw.replace(/^\//, ""));
    if (fs.existsSync(absolute)) return raw;
  }
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return normalizeImageUrl(raw);
  }
  const slug = row.slug ?? "";
  if (slug) {
    const local = findLocalDestinationImage(slug);
    if (local) return local.publicPath;
  }
  return normalizeImageUrl(raw);
}

export { extensionForUpload } from "@/lib/package-images";