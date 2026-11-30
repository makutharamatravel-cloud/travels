/** Column index 1 = A, 27 = AA, etc. */
export function columnLetter(oneBased: number): string {
  let n = oneBased;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function maxColumnCount(rows: string[][]): number {
  let max = 1;
  for (const row of rows) {
    if (row.length > max) max = row.length;
  }
  return max;
}

function quoteSheetTab(tab: string): string {
  const trimmed = tab.trim();
  if (!trimmed) return "''";
  return `'${trimmed.replace(/'/g, "''")}'`;
}

/** Full tab rectangle for read (wide enough for extended package columns). */
export function sheetReadRange(tab: string): string {
  return `${quoteSheetTab(tab)}!A1:AZ2000`;
}

export function sheetWriteRange(tab: string, rows: string[][]): string {
  const cols = Math.max(26, maxColumnCount(rows));
  const endCol = columnLetter(cols);
  const endRow = Math.max(rows.length, 1);
  return `${quoteSheetTab(tab)}!A1:${endCol}${endRow}`;
}

export function sheetClearTailRange(tab: string, fromRow: number, toRow: number, colCount: number): string {
  const endCol = columnLetter(Math.max(26, colCount));
  return `${quoteSheetTab(tab)}!A${fromRow}:${endCol}${toRow}`;
}