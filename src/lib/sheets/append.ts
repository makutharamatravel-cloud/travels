import "server-only";

import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { sheetReadRange } from "@/lib/sheets/range";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";
import { withSheetRetries } from "@/lib/sheets/sheet-retry";
import { connection } from "next/server";

export async function appendSheetRows(tab: string, rows: (string | number)[][]) {
  const sheets = await getGoogleSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: sheetReadRange(tab),
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: {
      values: rows.map((row) =>
        row.map((cell) => {
          const text = String(cell);
          // Keep YYYY-MM-DD as text so Sheets does not rewrite it as 30/11/2026.
          return /^\d{4}-\d{2}-\d{2}$/.test(text) ? `'${text}` : text;
        }),
      ),
    },
  });
  bustSheetTabCache(tab);
}

export async function getSheetValues(tab: string): Promise<string[][]> {
  await connection();
  return withSheetRetries(`read tab "${tab}"`, async () => {
    const sheets = await getGoogleSheetsClient();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: getSpreadsheetId(),
      range: sheetReadRange(tab),
    });
    return (res.data.values ?? []) as string[][];
  });
}