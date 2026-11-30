import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";

export async function GET() {
  try {
    const sheets = await getGoogleSheetsClient();
    const spreadsheetId = getSpreadsheetId();

    const meta = await sheets.spreadsheets.get({
      spreadsheetId,
      fields: "properties.title,sheets.properties.title",
    });

    const firstTitle =
      meta.data.sheets?.[0]?.properties?.title ?? "Sheet1";

    const cell = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${firstTitle}!A1`,
    });

    const a1 = cell.data.values?.[0]?.[0] ?? null;

    return Response.json({
      ok: true,
      spreadsheetTitle: meta.data.properties?.title ?? null,
      tab: firstTitle,
      a1,
      message:
        a1 === null
          ? "Connected. Cell A1 is empty — you can put a label there or add a `settings` tab later."
          : "Connected. Read cell A1 successfully.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error connecting to Sheets";

    return Response.json(
      {
        ok: false,
        error: message,
        hints: [
          "Share the spreadsheet with the service account email (client_email in JSON) as Editor.",
          "Check GOOGLE_SHEETS_ID and GOOGLE_APPLICATION_CREDENTIALS in .env.local.",
          "Enable Google Sheets API in Google Cloud for this project.",
        ],
      },
      { status: 500 },
    );
  }
}