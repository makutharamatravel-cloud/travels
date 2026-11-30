export type CropTransform = {
  /** 1 = minimum cover; higher = zoom in */
  scale: number;
  offsetX: number;
  offsetY: number;
};

const FRAME_WIDTH = 400;

export function computeCropRect(
  naturalWidth: number,
  naturalHeight: number,
  aspect: number,
  transform: CropTransform,
): { sx: number; sy: number; sw: number; sh: number } {
  const frame = { w: FRAME_WIDTH, h: FRAME_WIDTH / aspect };
  const baseScale = Math.max(frame.w / naturalWidth, frame.h / naturalHeight);
  const scale = baseScale * Math.max(1, transform.scale);
  const dispW = naturalWidth * scale;
  const dispH = naturalHeight * scale;
  const defaultX = (frame.w - dispW) / 2;
  const defaultY = (frame.h - dispH) / 2;
  const imgX = defaultX + transform.offsetX;
  const imgY = defaultY + transform.offsetY;

  const sx = Math.max(0, (0 - imgX) / scale);
  const sy = Math.max(0, (0 - imgY) / scale);
  const sw = Math.min(naturalWidth - sx, frame.w / scale);
  const sh = Math.min(naturalHeight - sy, frame.h / scale);

  return { sx, sy, sw, sh };
}

export async function cropImageToFile(
  image: HTMLImageElement,
  aspect: number,
  transform: CropTransform,
  options?: { outWidth?: number; fileName?: string; mime?: "image/jpeg" | "image/png" | "image/webp" },
): Promise<File> {
  const outWidth = options?.outWidth ?? 1400;
  const outHeight = Math.round(outWidth / aspect);
  const { sx, sy, sw, sh } = computeCropRect(image.naturalWidth, image.naturalHeight, aspect, transform);
  const mime = options?.mime ?? "image/jpeg";

  const canvas = document.createElement("canvas");
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, outWidth, outHeight);
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, outWidth, outHeight);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), mime, 0.9);
  });
  if (!blob) throw new Error("Gagal memproses crop");

  const name = options?.fileName ?? "hero.jpg";
  return new File([blob], name, { type: mime });
}