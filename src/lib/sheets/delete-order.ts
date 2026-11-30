import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { getSheetValues } from "@/lib/sheets/append";

async function removeRowsWhere(
  tab: string,
  match: (headers: string[], row: string[]) => boolean,
): Promise<boolean> {
  const all = await getSheetValues(tab);
  if (all.length < 1) return false;

  const headers = all[0].map((h) => h.toLowerCase());
  const kept: string[][] = [all[0]];
  let removed = false;
  for (let i = 1; i < all.length; i++) {
    if (match(headers, all[i])) {
      removed = true;
      continue;
    }
    kept.push(all[i]);
  }
  if (!removed) return false;

  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${tab}!A1:Z${Math.max(kept.length, 2)}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: kept },
  });
  if (kept.length < all.length) {
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: `${tab}!A${kept.length + 1}:Z${all.length}`,
    });
  }
  return true;
}

export async function deleteOrderFromSheets(orderId: string): Promise<boolean> {
  const idIdxFrom = (headers: string[]) => headers.indexOf("id");
  const orderIdxFrom = (headers: string[]) => headers.indexOf("order_id");

  const orderRemoved = await removeRowsWhere("orders", (headers, row) => {
    const idIdx = idIdxFrom(headers);
    return idIdx >= 0 && row[idIdx] === orderId;
  });
  await removeRowsWhere("order_lines", (headers, row) => {
    const orderIdx = orderIdxFrom(headers);
    return orderIdx >= 0 && row[orderIdx] === orderId;
  });

  return orderRemoved;
}