/** Turn Google Drive share links into a URL suitable for next/image. */
export function normalizeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const fileIdMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (fileIdMatch && trimmed.includes("drive.google.com")) {
    return `https://drive.google.com/uc?export=view&id=${fileIdMatch[1]}`;
  }

  return trimmed;
}