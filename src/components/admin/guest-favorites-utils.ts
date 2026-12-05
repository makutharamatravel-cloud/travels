import { isSheetFlagOn } from "@/lib/sheets/sheet-flag";

export type Row = Record<string, string>;

export function isTruthyPopular(raw: string | undefined): boolean {
  return isSheetFlagOn(raw, false);
}

export function isTruthyActive(raw: string | undefined): boolean {
  return isSheetFlagOn(raw, true);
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