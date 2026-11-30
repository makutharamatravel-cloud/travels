import "server-only";

import { getCachedSheetValues } from "@/lib/sheets/cached";

export async function getSheetRows(tabName: string): Promise<Record<string, string>[]> {
  let rows: string[][] = [];
  try {
    rows = await getCachedSheetValues(tabName);
  } catch {
    return [];
  }

  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((cell) => String(cell ?? "").trim().toLowerCase());

  return rows.slice(1).flatMap((row) => {
    if (!row.some((cell) => String(cell ?? "").trim())) {
      return [];
    }
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      if (header) {
        record[header] = String(row[index] ?? "").trim();
      }
    });
    return [record];
  });
}

export function isTruthy(value: string | undefined): boolean {
  if (!value) return false;
  const v = value.toLowerCase();
  if (["true", "1", "yes"].includes(v)) return true;
  return !["false", "0", "no"].includes(v);
}