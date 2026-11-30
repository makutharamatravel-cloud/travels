import fs from "fs";
import path from "path";
import { destinationsPublicDir } from "@/lib/destination-images";

export const DESTINATION_HERO_VIDEO_NONE = "none";

const VIDEO_EXTENSIONS = [".mp4", ".webm"] as const;

export function heroVideoFilename(slug: string, ext: ".mp4" | ".webm" = ".mp4"): string {
  return `${slug}-hero${ext}`;
}

export function heroVideoPublicPath(slug: string, ext: ".mp4" | ".webm" = ".mp4"): string {
  return `/destinations/${heroVideoFilename(slug, ext)}`;
}

export function findLocalDestinationHeroVideo(slug: string): { absolute: string; publicPath: string } | null {
  const dir = destinationsPublicDir();
  for (const ext of VIDEO_EXTENSIONS) {
    const absolute = path.join(dir, heroVideoFilename(slug, ext));
    if (fs.existsSync(absolute)) {
      return { absolute, publicPath: heroVideoPublicPath(slug, ext) };
    }
  }
  return null;
}

export function deleteLocalDestinationHeroVideos(slug: string): void {
  const dir = destinationsPublicDir();
  for (const ext of VIDEO_EXTENSIONS) {
    const absolute = path.join(dir, heroVideoFilename(slug, ext));
    if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
  }
}

export function videoExtensionForUpload(mime: string): ".mp4" | ".webm" | null {
  if (mime === "video/mp4" || mime === "video/quicktime") return ".mp4";
  if (mime === "video/webm") return ".webm";
  return null;
}