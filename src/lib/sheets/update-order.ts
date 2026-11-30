import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { getSheetValues } from "@/lib/sheets/append";

export async function findOrderRowIndex(orderId: string): Promise<number | null> {
  const rows = await getSheetValues("orders");
  if (rows.length < 2) return null;
  const headers = rows[0].map((h) => h.toLowerCase());
  const idIdx = headers.indexOf("id");
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][idIdx] === orderId) return i + 1;
  }
  return null;
}

export async function updateOrderCells(
  orderId: string,
  patch: Record<string, string>,
): Promise<void> {
  const rows = await getSheetValues("orders");
  if (rows.length < 2) throw new Error("No orders sheet.");
  const headers = rows[0].map((h) => h.toLowerCase());
  const idIdx = headers.indexOf("id");
  let rowNumber: number | null = null;
  let rowData: string[] | null = null;

  for (let i = 1; i < rows.length; i++) {
    if (rows[i][idIdx] === orderId) {
      rowNumber = i + 1;
      rowData = [...rows[i]];
      break;
    }
  }
  if (!rowNumber || !rowData) throw new Error("Order not found.");

  for (const [key, value] of Object.entries(patch)) {
    const col = headers.indexOf(key.toLowerCase());
    if (col === -1) continue;
    while (rowData.length <= col) rowData.push("");
    rowData[col] = value;
  }

  const sheets = await getGoogleSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `orders!A${rowNumber}:Z${rowNumber}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [rowData] },
  });
}

export async function findOrderByIdempotencyKey(key: string): Promise<string | null> {
  const rows = await getSheetValues("orders");
  if (rows.length < 2) return null;
  const headers = rows[0].map((h) => h.toLowerCase());
  const keyIdx = headers.indexOf("idempotency_key");
  const idIdx = headers.indexOf("id");
  if (keyIdx === -1) return null;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][keyIdx] === key) return rows[i][idIdx] ?? null;
  }
  return null;
}