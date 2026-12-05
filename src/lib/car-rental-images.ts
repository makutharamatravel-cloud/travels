import fs from "fs";
import path from "path";
import { extensionForUpload } from "@/lib/package-images";

const EXTENSIONS = [".jpg", ".jpeg", ".webp", ".png"] as const;

export function carRentalPublicDir(): string {
  return path.join(process.cwd(), "public", "car-rental");
}

export function findLocalCarRentalImage(slug: string): { absolute: string; publicPath: string } | null {
  const dir = carRentalPublicDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${slug}${ext}`);
    if (fs.existsSync(absolute)) {
      return { absolute, publicPath: `/car-rental/${slug}${ext}` };
    }
  }
  return null;
}

export function deleteLocalCarRentalImages(slug: string): void {
  const dir = carRentalPublicDir();
  for (const ext of EXTENSIONS) {
    const absolute = path.join(dir, `${slug}${ext}`);
    if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
  }
}

export { extensionForUpload };