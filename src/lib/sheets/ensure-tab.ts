import "server-only";

import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { sheetWriteRange } from "@/lib/sheets/range";

export const DESTINATIONS_SHEET_HEADERS = [
  "slug",
  "title_en",
  "title_id",
  "description_en",
  "description_id",
  "image_url",
  "hero_video_url",
  "hero_video_poster",
  "href",
  "cta",
  "available",
  "active",
  "sort_order",
  "map_x",
  "map_y",
  "profile_json_en",
  "profile_json_id",
] as const;

export async function ensureSpreadsheetTab(tab: string, headers: readonly string[]): Promise<void> {
  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties.title",
  });
  const titles = meta.data.sheets?.map((s) => s.properties?.title).filter(Boolean) as string[] | undefined;
  if (titles?.includes(tab)) return;

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [{ addSheet: { properties: { title: tab } } }],
    },
  });

  const row = [...headers];
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: sheetWriteRange(tab, [row]),
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [row] },
  });
}

export async function ensureDestinationsTab(): Promise<void> {
  await ensureSpreadsheetTab("destinations", DESTINATIONS_SHEET_HEADERS);
}