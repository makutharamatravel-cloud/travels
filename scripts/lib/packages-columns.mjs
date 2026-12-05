/** Canonical row-1 headers for tab `packages` (matches docs/SPREADSHEET.md + popular_rank). */
export const PACKAGE_HEADERS = [
  "slug",
  "title_en",
  "title_id",
  "price_display",
  "price_compare_at",
  "discount_percent",
  "rating",
  "review_count",
  "duration_bucket",
  "duration_label",
  "location",
  "day_type",
  "badge",
  "price_note",
  "description_en",
  "description_id",
  "features",
  "features_id",
  "popular",
  "popular_rank",
  "active",
  "cta",
  "cta_id",
  "hero_image_url",
];

export function normHeader(h) {
  return String(h ?? "")
    .trim()
    .toLowerCase();
}

/** Reorder row 1 and remap data by header name; unknown columns append after canonical. */
export function remapPackagesSheet(rows) {
  if (!rows.length) {
    return [PACKAGE_HEADERS];
  }
  const oldHeader = rows[0].map((h) => String(h).trim());
  const oldNorm = oldHeader.map(normHeader);
  const idxByNorm = new Map(oldNorm.map((h, i) => [h, i]));
  const canonNorm = new Set(PACKAGE_HEADERS.map(normHeader));
  const extras = oldHeader.filter((h) => h && !canonNorm.has(normHeader(h)));
  const newHeader = [...PACKAGE_HEADERS, ...extras];
  const dataRows = rows.slice(1);
  const width = newHeader.length;
  const out = [newHeader];
  for (const row of dataRows) {
    const cells = newHeader.map((col) => {
      const i = idxByNorm.get(normHeader(col));
      return i == null || i < 0 ? "" : String(row[i] ?? "");
    });
    while (cells.length < width) cells.push("");
    out.push(cells);
  }
  return out;
}