export type Row = Record<string, string>;

export function isTruthyPopular(raw: string | undefined): boolean {
  const v = raw?.trim().toLowerCase();
  return v === "true" || v === "1" || v === "yes";
}

export function isTruthyActive(raw: string | undefined): boolean {
  const v = raw?.trim().toLowerCase();
  if (!v) return true;
  return v !== "false" && v !== "0" && v !== "no";
}

export function sortPopularRows(rows: Row[]): Row[] {
  return rows
    .filter((r) => r.slug && isTruthyPopular(r.popular))
    .sort((a, b) => {
      const ra = Number.parseInt(a.popular_rank || "999", 10);
      const rb = Number.parseInt(b.popular_rank || "999", 10);
      if (Number.isFinite(ra) && Number.isFinite(rb) && ra !== rb) return ra - rb;
      return (a.title_en || a.slug || "").localeCompare(b.title_en || b.slug || "");
    });
}