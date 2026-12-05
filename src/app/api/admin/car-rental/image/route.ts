import fs from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import {
  carRentalPublicDir,
  deleteLocalCarRentalImages,
  extensionForUpload,
} from "@/lib/car-rental-images";
import { carImageKey } from "@/lib/pricing/car-settings-keys";
import { upsertSetting } from "@/lib/sheets/sheet-crud";

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const form = await request.formData();
  const slug = String(form.get("slug") ?? "").trim();
  const file = form.get("file");
  if (!slug || !(file instanceof File)) {
    return Response.json({ ok: false, error: "slug and file required" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ ok: false, error: "File too large (max 8MB)" }, { status: 400 });
  }

  const ext = extensionForUpload(file.type);
  if (!ext) {
    return Response.json({ ok: false, error: "Use JPG, PNG, or WebP" }, { status: 400 });
  }

  const dir = carRentalPublicDir();
  fs.mkdirSync(dir, { recursive: true });
  deleteLocalCarRentalImages(slug);

  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = `${slug}${ext}`;
  fs.writeFileSync(path.join(dir, filename), buffer);

  const publicPath = `/car-rental/${filename}`;
  await upsertSetting(carImageKey(slug), publicPath);
  revalidatePath("/car-rental");
  revalidatePath("/admin/car-rental");

  return Response.json({ ok: true, image_url: publicPath });
}