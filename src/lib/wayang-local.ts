import fs from "fs";
import path from "path";

const EXTENSIONS = [".jpg", ".jpeg", ".webp", ".png"] as const;

/** Local files in public/wayang/{slug}.{ext} — no spreadsheet URL needed. */
export function localWayangImagePath(slug: string): string | null {
  const dir = path.join(process.cwd(), "public", "wayang");
  for (const ext of EXTENSIONS) {
    const file = path.join(dir, `${slug}${ext}`);
    if (fs.existsSync(file)) {
      return `/wayang/${slug}${ext}`;
    }
  }
  return null;
}