export function slugifyPackageTitle(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 72);

  return base || "package";
}

export function ensureUniquePackageSlug(
  base: string,
  existingSlugs: string[],
  exceptSlug?: string,
): string {
  const taken = new Set(
    existingSlugs.map((s) => s.trim().toLowerCase()).filter((s) => s && s !== exceptSlug?.toLowerCase()),
  );
  let candidate = base;
  let n = 2;
  while (taken.has(candidate.toLowerCase())) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  return candidate;
}