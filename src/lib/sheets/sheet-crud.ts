import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { appendSheetRows, getSheetValues } from "@/lib/sheets/append";
import { maxColumnCount, sheetClearTailRange, sheetWriteRange } from "@/lib/sheets/range";
import { sheetBooleanCell } from "@/lib/sheets/sheet-flag";
import { withSheetRetries } from "@/lib/sheets/sheet-retry";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";

export async function writeTabRows(tab: string, rows: string[][]): Promise<void> {
  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const colCount = maxColumnCount(rows);
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: sheetWriteRange(tab, rows),
    valueInputOption: "USER_ENTERED",
    requestBody: { values: rows },
  });
  const prevLen = (await getSheetValues(tab)).length;
  if (rows.length < prevLen) {
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: sheetClearTailRange(tab, rows.length + 1, prevLen, colCount),
    });
  }
  bustSheetTabCache(tab);
}

/** Merge values into row matching keyColumn === keyValue, or append a new row. */
export async function upsertRowByKey(
  tab: string,
  keyColumn: string,
  keyValue: string,
  values: Record<string, string>,
): Promise<void> {
  const all = await getSheetValues(tab);
  if (all.length < 1) throw new Error(`Tab ${tab} has no header row.`);

  const headers = all[0].map((h) => String(h ?? "").trim());
  const headersLower = headers.map((h) => h.toLowerCase());
  const keyIdx = headersLower.indexOf(keyColumn.toLowerCase());
  if (keyIdx === -1) throw new Error(`Column ${keyColumn} not found on ${tab}.`);

  for (const k of Object.keys(values)) {
    const norm = k.trim().toLowerCase();
    if (!norm || headersLower.includes(norm)) continue;
    headers.push(k.trim());
    headersLower.push(norm);
  }

  let found = false;
  const next: string[][] = [headers];
  for (let i = 1; i < all.length; i++) {
    const row = [...all[i]];
    while (row.length < headers.length) row.push("");
    if (row[keyIdx] === keyValue) {
      found = true;
      for (const [k, v] of Object.entries(values)) {
        const col = headersLower.indexOf(k.toLowerCase());
        if (col === -1) continue;
        row[col] = sheetBooleanCell(v);
      }
    }
    next.push(row);
  }

  if (!found) {
    const row = new Array(headers.length).fill("");
    for (const [k, v] of Object.entries(values)) {
      const col = headersLower.indexOf(k.toLowerCase());
      if (col === -1) continue;
      row[col] = sheetBooleanCell(v);
    }
    row[keyIdx] = keyValue;
    next.push(row);
  }

  await writeTabRows(tab, next);
}

export async function deleteRowByKey(tab: string, keyColumn: string, keyValue: string): Promise<boolean> {
  const all = await getSheetValues(tab);
  if (all.length < 2) return false;
  const headersLower = all[0].map((h) => String(h ?? "").trim().toLowerCase());
  const keyIdx = headersLower.indexOf(keyColumn.toLowerCase());
  if (keyIdx === -1) return false;

  const wanted = keyValue.trim();
  const indexes: number[] = [];
  for (let i = 1; i < all.length; i++) {
    if (String(all[i]?.[keyIdx] ?? "").trim() === wanted) indexes.push(i);
  }
  if (indexes.length === 0) return false;

  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties(title,sheetId)",
  });
  const sheetId = meta.data.sheets?.find((sheet) => sheet.properties?.title === tab)?.properties?.sheetId;
  if (sheetId == null) return false;

  // Delete the sheet rows themselves. Rewriting the whole tab fails once a package cell is large.
  const requests = indexes
    .sort((a, b) => b - a)
    .map((startIndex) => ({
      deleteDimension: {
        range: {
          sheetId,
          dimension: "ROWS" as const,
          startIndex,
          endIndex: startIndex + 1,
        },
      },
    }));

  for (let i = 0; i < requests.length; i += 100) {
    const chunk = requests.slice(i, i + 100);
    await withSheetRetries(`delete ${tab} rows`, () =>
      sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: { requests: chunk },
      }),
    );
  }
  bustSheetTabCache(tab);
  return true;
}

export async function upsertSetting(key: string, value: string): Promise<void> {
  const keyNorm = key.trim();
  const all = await getSheetValues("settings");
  if (all.length < 1) {
    await appendSheetRows("settings", [["key", "value"], [keyNorm, value]]);
    return;
  }

  const headers = all[0].map((h) => String(h ?? "").trim());
  const headersLower = headers.map((h) => h.toLowerCase());
  const keyIdx = headersLower.indexOf("key");
  const valIdx = headersLower.indexOf("value");
  if (keyIdx === -1) throw new Error("settings tab missing key column.");

  const kept: string[][] = [all[0]];
  let wrote = false;
  for (let i = 1; i < all.length; i++) {
    const row = [...all[i]];
    while (row.length < headers.length) row.push("");
    const rowKey = String(row[keyIdx] ?? "").trim();
    if (rowKey.toLowerCase() === keyNorm.toLowerCase()) {
      if (!wrote) {
        row[keyIdx] = keyNorm;
        if (valIdx >= 0) row[valIdx] = sheetBooleanCell(value);
        else if (row.length > 1) row[1] = sheetBooleanCell(value);
        kept.push(row);
        wrote = true;
      }
      continue;
    }
    kept.push(row);
  }

  if (!wrote) {
    const row = new Array(headers.length).fill("");
    row[keyIdx] = keyNorm;
    if (valIdx >= 0) row[valIdx] = sheetBooleanCell(value);
    else row[1] = sheetBooleanCell(value);
    kept.push(row);
  }

  await writeTabRows("settings", kept);
}