import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { getSheetValues } from "@/lib/sheets/append";
import { getCachedSheetValues } from "@/lib/sheets/cached";
import { maxColumnCount, sheetClearTailRange, sheetWriteRange } from "@/lib/sheets/range";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";
import {
  inquiryRowKey,
  normalizeInquiryCreatedAt,
  type Inquiry,
} from "@/lib/sheets/inquiry-id";
import { trySheetRows } from "@/lib/sheets/try-sheet-read";

export type { Inquiry } from "@/lib/sheets/inquiry-id";
export { inquiryRowKey } from "@/lib/sheets/inquiry-id";

const INQUIRIES_TAB = "inquiries";

function inquiryStatus(row: string[], statusIdx: number): string {
  if (statusIdx >= 0) {
    return (row[statusIdx] ?? "new").toString().trim().toLowerCase() || "new";
  }
  if (row.length > 6) {
    return (row[6] ?? "new").toString().trim().toLowerCase() || "new";
  }
  return "new";
}

function columnLetter(index: number): string {
  let n = index;
  let label = "";
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

export async function listInquiries(options?: { fresh?: boolean }): Promise<Inquiry[]> {
  if (options?.fresh) {
    bustSheetTabCache(INQUIRIES_TAB);
  }
  const rows = options?.fresh
    ? await trySheetRows(() => getSheetValues(INQUIRIES_TAB), "read inquiries (fresh)")
    : await trySheetRows(() => getCachedSheetValues(INQUIRIES_TAB), "read inquiries");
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
      status: inquiryStatus(row, idx("status")),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function markInquiryRead(createdAt: string, email: string): Promise<boolean> {
  const rows = await getSheetValues(INQUIRIES_TAB);
  if (rows.length < 2) return false;

  let header = rows[0].map((h) => String(h).trim());
  const hadStatusHeader = header.some((h) => h.toLowerCase() === "status");
  if (!hadStatusHeader) {
    header = [...header, "status"];
    rows[0] = header;
    for (let i = 1; i < rows.length; i++) {
      while (rows[i].length < header.length) rows[i].push("");
      const existing = rows[i][header.length - 1]?.trim();
      if (!existing) rows[i][header.length - 1] = rows[i].length > 6 ? (rows[i][6] ?? "new") : "new";
    }
  }

  const headers = header.map((h) => h.toLowerCase());
  const createdIdx = headers.indexOf("created_at");
  const emailIdx = headers.indexOf("email");
  let statusIdx = headers.indexOf("status");
  if (statusIdx < 0) statusIdx = header.length - 1;

  const wantCreated = normalizeInquiryCreatedAt(createdAt);
  const wantEmail = email.trim().toLowerCase();

  let rowNumber: number | null = null;
  for (let i = 1; i < rows.length; i++) {
    const rowCreated = normalizeInquiryCreatedAt(String(rows[i][createdIdx >= 0 ? createdIdx : 0] ?? ""));
    const rowEmail = String(rows[i][emailIdx >= 0 ? emailIdx : 2] ?? "")
      .trim()
      .toLowerCase();
    if (rowCreated === wantCreated && rowEmail === wantEmail) {
      rowNumber = i + 1;
      while (rows[i].length <= statusIdx) rows[i].push("");
      rows[i][statusIdx] = "read";
      break;
    }
  }
  if (!rowNumber) return false;

  const sheets = await getGoogleSheetsClient();
  const range = hadStatusHeader
    ? `${INQUIRIES_TAB}!${columnLetter(statusIdx)}${rowNumber}`
    : `${INQUIRIES_TAB}!A1`;
  if (hadStatusHeader) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [["read"]] },
    });
  } else {
    await sheets.spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: rows },
    });
  }

  bustSheetTabCache(INQUIRIES_TAB);
  return true;
}

export type InquiryDeleteKey = { createdAt: string; email: string };

export async function deleteInquiriesFromSheets(
  keys: InquiryDeleteKey[],
): Promise<{ deleted: InquiryDeleteKey[]; failed: InquiryDeleteKey[] }> {
  const want = new Set(keys.map((k) => inquiryRowKey(k.createdAt, k.email)));
  if (want.size === 0) return { deleted: [], failed: [] };

  const all = await getSheetValues(INQUIRIES_TAB);
  if (all.length < 1) {
    return { deleted: [], failed: keys };
  }

  const headers = all[0].map((h) => String(h).trim().toLowerCase());
  const createdIdx = headers.indexOf("created_at");
  const emailIdx = headers.indexOf("email");

  const deleted: InquiryDeleteKey[] = [];
  const kept: string[][] = [all[0]];

  for (let i = 1; i < all.length; i++) {
    const row = [...all[i]];
    while (row.length < headers.length) row.push("");
    const created = normalizeInquiryCreatedAt(String(row[createdIdx >= 0 ? createdIdx : 0] ?? ""));
    const email = String(row[emailIdx >= 0 ? emailIdx : 2] ?? "")
      .trim()
      .toLowerCase();
    const key = inquiryRowKey(created, email);
    if (email && want.has(key)) {
      deleted.push({ createdAt: created, email });
      continue;
    }
    kept.push(row);
  }

  if (deleted.length === 0) {
    return { deleted: [], failed: keys };
  }

  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const colCount = maxColumnCount(all);

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: sheetWriteRange(INQUIRIES_TAB, kept),
    valueInputOption: "USER_ENTERED",
    requestBody: { values: kept },
  });

  if (kept.length < all.length) {
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: sheetClearTailRange(INQUIRIES_TAB, kept.length + 1, all.length, colCount),
    });
  }

  bustSheetTabCache(INQUIRIES_TAB);

  const deletedKeys = new Set(deleted.map((d) => inquiryRowKey(d.createdAt, d.email)));
  const failed = keys.filter((k) => !deletedKeys.has(inquiryRowKey(k.createdAt, k.email)));
  return { deleted, failed };
}