import fs from "fs";
import path from "path";
import { connection } from "next/server";
import { packageUploadsDir } from "@/lib/package-images";
import { readPackageImageBlob } from "@/lib/package-image-blobs";

const FILE_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*--[a-z0-9]+\.(?:jpe?g|png|webp)$/i;

function contentType(filename: string, stored?: string): string {
  if (stored && stored.startsWith("image/")) return stored;
  const lower = filename.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  await connection();
  const { file } = await context.params;
  const filename = path.basename(file);
  if (!FILE_NAME.test(filename)) {
    return new Response("Not found", { status: 404 });
  }

  const absolute = path.join(packageUploadsDir(), filename);
  if (fs.existsSync(absolute)) {
    const data = fs.readFileSync(absolute);
    return new Response(data, {
      headers: {
        "Content-Type": contentType(filename),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  const stored = await readPackageImageBlob(filename);
  if (!stored) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(stored.buffer), {
    headers: {
      "Content-Type": contentType(filename, stored.mime),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
