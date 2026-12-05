import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { getSheetValues } from "@/lib/sheets/append";
import { maxColumnCount, sheetClearTailRange, sheetWriteRange } from "@/lib/sheets/range";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";

async function removeRowsWhereIds(
  tab: string,
  idColumn: "id" | "order_id",
  orderIds: Set<string>,
): Promise<string[]> {
  if (orderIds.size === 0) return [];

  const all = await getSheetValues(tab);
  if (all.length < 1) return [];

  const headers = all[0].map((h) => String(h).trim().toLowerCase());
  const idIdx = headers.indexOf(idColumn);
  if (idIdx < 0) {
    throw new Error(`Tab "${tab}" has no "${idColumn}" column — cannot delete.`);
  }

  const removed: string[] = [];
  const kept: string[][] = [all[0]];

  for (let i = 1; i < all.length; i++) {
    const row = [...all[i]];
    while (row.length < headers.length) row.push("");
    const cellId = String(row[idIdx] ?? "").trim();
    if (cellId && orderIds.has(cellId)) {
      removed.push(cellId);
      continue;
    }
    kept.push(row);
  }

  if (removed.length === 0) return [];

  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const colCount = maxColumnCount(all);

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: sheetWriteRange(tab, kept),
    valueInputOption: "USER_ENTERED",
    requestBody: { values: kept },
  });

  if (kept.length < all.length) {
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: sheetClearTailRange(tab, kept.length + 1, all.length, colCount),
    });
  }

  bustSheetTabCache(tab);
  return removed;
}

export async function deleteOrderFromSheets(orderId: string): Promise<boolean> {
  const id = orderId.trim();
  if (!id) return false;
  const want = new Set([id]);
  const removed = await removeRowsWhereIds("orders", "id", want);
  await removeRowsWhereIds("order_lines", "order_id", want);
  return removed.includes(id);
}

export async function deleteOrdersFromSheets(
  orderIds: string[],
): Promise<{ deleted: string[]; failed: string[] }> {
  const want = new Set(orderIds.map((id) => id.trim()).filter(Boolean));
  if (want.size === 0) return { deleted: [], failed: [] };

  const removedFromOrders = await removeRowsWhereIds("orders", "id", want);
  await removeRowsWhereIds("order_lines", "order_id", want);

  const deleted = [...new Set(removedFromOrders)];
  const failed = [...want].filter((id) => !deleted.includes(id));
  return { deleted, failed };
}