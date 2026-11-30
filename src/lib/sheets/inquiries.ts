import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { getCachedSheetValues } from "@/lib/sheets/cached";

export type Inquiry = {
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  locale: string;
  status: string;
};

export async function listInquiries(): Promise<Inquiry[]> {
  const rows = await getCachedSheetValues("inquiries");
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase());
  const idx = (name: string) => headers.indexOf(name);

  return rows
    .slice(1)
    .filter((r) => r.some((c) => String(c).trim()))
    .map((row) => ({
      createdAt: row[idx("created_at")] ?? row[0] ?? "",
      name: row[idx("name")] ?? "",
      email: row[idx("email")] ?? "",
      phone: row[idx("phone")] ?? "",
      message: row[idx("message")] ?? "",
      locale: row[idx("locale")] ?? "",
      status: (row[idx("status")] ?? "new").toLowerCase() || "new",
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function markInquiryRead(createdAt: string, email: string): Promise<boolean> {
  const rows = await getCachedSheetValues("inquiries");
  if (rows.length < 2) return false;

  let header = rows[0].map((h) => String(h).trim());
  if (!header.some((h) => h.toLowerCase() === "status")) {
    header = [...header, "status"];
    rows[0] = header;
    for (let i = 1; i < rows.length; i++) {
      while (rows[i].length < header.length) rows[i].push("");
      if (!rows[i][header.length - 1]) rows[i][header.length - 1] = "new";
    }
  }

  const headers = header.map((h) => h.toLowerCase());
  const createdIdx = headers.indexOf("created_at");
  const emailIdx = headers.indexOf("email");
  const statusIdx = headers.indexOf("status");

  let rowNumber: number | null = null;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][createdIdx] === createdAt && rows[i][emailIdx] === email) {
      rowNumber = i + 1;
      break;
    }
  }
  if (!rowNumber) return false;

  const col = String.fromCharCode(65 + statusIdx);
  const sheets = await getGoogleSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `inquiries!${col}${rowNumber}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [["read"]] },
  });
  return true;
}