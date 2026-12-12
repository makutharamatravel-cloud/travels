import fs from "fs";
import path from "path";
import { normalizeImageUrl } from "@/lib/image-url";
import { splitPipeList } from "@/lib/pipe-list";

export const PACKAGE_IMAGE_NONE = "none";
export const PACKAGE_GALLERY_COLUMN = "gallery_image_urls";
/** Hero plus optional carousel frames. */
export const MAX_PACKAGE_IMAGES = 8;

const EXTENSIONS = [".jpg", ".jpeg", ".webp", ".png"] as const;

export function journeysPublicDir(): string {
  return path.join(process.cwd(), "public", "journeys");
}

export function isSafePackageSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug);
}

/** `{slug}--{stamp}.ext` so `jakarta-half-day` does not match `jakarta-half-day-lunch`. */
function uploadNamePrefix(slug: string): string {
  return `${slug}--`;
}

export function packageUploadsDir(): string {
  return path.join(journeysPublicDir(), "uploads");
}

function stockPackageImage(slug: string): { absolute: string; publicPath: string } | null {
  const dir = journeysPublicDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${slug}${ext}`);
    if (fs.existsSync(absolute)) {
      return { absolute, publicPath: `/journeys/${slug}${ext}` };
    }
  }
  return null;
}

export function findLocalPackageImage(slug: string): { absolute: string; publicPath: string } | null {
  if (!isSafePackageSlug(slug)) return null;
  return stockPackageImage(slug) ?? newestPackageUpload(slug);
}

function newestPackageUpload(slug: string): { absolute: string; publicPath: string } | null {
  const dir = packageUploadsDir();
  if (!fs.existsSync(dir)) return null;
  const prefix = uploadNamePrefix(slug);
  let newest: { absolute: string; publicPath: string; mtime: number } | null = null;
  for (const name of fs.readdirSync(dir)) {
    if (!name.startsWith(prefix)) continue;
    if (!EXTENSIONS.some((ext) => name.toLowerCase().endsWith(ext))) continue;
    const absolute = path.join(dir, name);
    const mtime = fs.statSync(absolute).mtimeMs;
    if (!newest || mtime >= newest.mtime) {
      newest = { absolute, publicPath: `/journeys/uploads/${name}`, mtime };
    }
  }
  return newest ? { absolute: newest.absolute, publicPath: newest.publicPath } : null;
}

export function allocatePackageUpload(slug: string, ext: string): { filename: string; publicPath: string } {
  const stamp = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const filename = `${slug}--${stamp}${ext}`;
  return { filename, publicPath: `/journeys/uploads/${filename}` };
}

/** Best-effort local copy. Vercel’s deployment disk is read-only, so this can fail. */
export function tryWritePackageUploadFile(publicPath: string, buffer: Buffer): boolean {
  const filename = uploadFilename(publicPath);
  if (!filename) return false;
  try {
    const dir = packageUploadsDir();
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, filename), buffer);
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "EROFS" || code === "EPERM" || code === "EACCES" || code === "ENOENT") return false;
    throw err;
  }
}

export function writePackageUpload(slug: string, buffer: Buffer, ext: string): string {
  const { publicPath } = allocatePackageUpload(slug, ext);
  if (!tryWritePackageUploadFile(publicPath, buffer)) {
    throw new Error("Folder upload tidak bisa ditulis.");
  }
  return publicPath;
}

export function uploadFilename(publicPath: string): string | null {
  const parsed = journeyImageUrl(publicPath);
  if (!parsed) return null;
  const pathname = (parsed.split("?")[0] ?? parsed).replace(/\\/g, "/");
  const prefix = "/journeys/uploads/";
  if (!pathname.startsWith(prefix) || pathname.includes("..")) return null;
  const filename = pathname.slice(prefix.length);
  if (!filename || filename.includes("/")) return null;
  return filename;
}

export function mimeForExtension(ext: string): string {
  const map: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
  };
  return map[ext.toLowerCase()] ?? "application/octet-stream";
}

export function unlinkPublicJourneyImage(publicPath: string): void {
  const parsed = journeyImageUrl(publicPath);
  if (!parsed) return;
  const pathname = parsed.split("?")[0] ?? parsed;
  if (!pathname.startsWith("/journeys/uploads/") || pathname.includes("..")) return;
  const absolute = path.join(process.cwd(), "public", pathname.replace(/^\//, ""));
  if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
}

function unlinkIfPresent(absolute: string): void {
  try {
    if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    // Vercel’s disk is read-only, and Windows keeps a served file locked.
    if (code === "EROFS" || code === "EPERM" || code === "EACCES" || code === "ENOENT" || code === "EBUSY") {
      return;
    }
    throw err;
  }
}

export function deleteLocalPackageImages(slug: string): void {
  if (!isSafePackageSlug(slug)) return;
  const dir = journeysPublicDir();
  for (const ext of EXTENSIONS) {
    unlinkIfPresent(path.join(dir, `${slug}${ext}`));
  }
  const uploads = packageUploadsDir();
  if (!fs.existsSync(uploads)) return;
  const prefix = uploadNamePrefix(slug);
  for (const name of fs.readdirSync(uploads)) {
    if (!name.startsWith(prefix)) continue;
    unlinkIfPresent(path.join(uploads, name));
  }
}

/** Keep `?v=` so a replaced file is not served from an old cached URL. */
export function journeyImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  const queryAt = trimmed.indexOf("?");
  const pathname = queryAt === -1 ? trimmed : trimmed.slice(0, queryAt);
  if (!pathname.startsWith("/journeys/") || pathname.includes("..")) return null;
  return trimmed;
}

export function resolveStoredPackageImage(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === PACKAGE_IMAGE_NONE || trimmed.toLowerCase() === "none") {
    return null;
  }
  const localJourney = journeyImageUrl(trimmed);
  if (localJourney) return localJourney;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return normalizeImageUrl(trimmed);
  }
  return null;
}

/** First slide is the card photo. Further slides are optional carousel frames. */
export function resolvePackageGallery(row: Record<string, string>): string[] {
  const hero = resolvePackageHeroImage(row);
  const extras = splitPipeList(row[PACKAGE_GALLERY_COLUMN] ?? "")
    .map((item) => resolveStoredPackageImage(item))
    .filter((item): item is string => Boolean(item));
  const seen = new Set<string>();
  const images: string[] = [];
  for (const url of hero ? [hero, ...extras] : extras) {
    const key = url.split("?")[0] ?? url;
    if (seen.has(key)) continue;
    seen.add(key);
    images.push(url);
    if (images.length >= MAX_PACKAGE_IMAGES) break;
  }
  return images;
}

export function resolvePackageHeroImage(row: Record<string, string>): string | null {
  const raw = (row.hero_image_url ?? row.image_url ?? "").trim();
  if (raw.toLowerCase() === PACKAGE_IMAGE_NONE) return null;
  if (raw.toLowerCase() === "none") return null;
  const localJourney = journeyImageUrl(raw);
  if (localJourney) return localJourney;
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return normalizeImageUrl(raw);
  }
  const slug = row.slug ?? "";
  if (!raw && slug && isSafePackageSlug(slug)) {
    const local = stockPackageImage(slug);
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