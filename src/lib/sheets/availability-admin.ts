import { sheetDateIso } from "@/lib/booking/sheet-date";
import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { appendSheetRows, getSheetValues } from "@/lib/sheets/append";
import { getCachedSheetValues } from "@/lib/sheets/cached";

export type AvailabilityOverride = {
  date: string;
  packageSlug: string;
  transport: "vip" | "shared";
  capacity: number;
};

export async function listAvailabilityOverrides(): Promise<AvailabilityOverride[]> {
  const rows = await getCachedSheetValues("availability");
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase());
  const dateIdx = headers.indexOf("date");
  const pkgIdx = headers.indexOf("package_slug");
  const transportIdx = headers.indexOf("transport");
  const capIdx = headers.indexOf("capacity");

  const out: AvailabilityOverride[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const capacity = Number.parseInt(row[capIdx] ?? "", 10);
    if (!row[dateIdx] || !Number.isFinite(capacity)) continue;
    const transport = (row[transportIdx] ?? "shared").toLowerCase();
    out.push({
      date: sheetDateIso(row[dateIdx]),
      packageSlug: row[pkgIdx] ?? "",
      transport: transport === "vip" ? "vip" : "shared",
      capacity,
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export async function upsertAvailabilityOverride(input: AvailabilityOverride): Promise<void> {
  const rows = await getSheetValues("availability");
  if (rows.length < 1) {
    await appendSheetRows("availability", [
      ["date", "package_slug", "transport", "capacity", "booked"],
      [input.date, input.packageSlug, input.transport, String(input.capacity), ""],
    ]);
    return;
  }

  const headers = rows[0].map((h) => h.toLowerCase());
  const dateIdx = headers.indexOf("date");
  const pkgIdx = headers.indexOf("package_slug");
  const transportIdx = headers.indexOf("transport");
  const capIdx = headers.indexOf("capacity");

  let matchRow: number | null = null;
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (
      sheetDateIso(row[dateIdx]) === input.date &&
      row[pkgIdx] === input.packageSlug &&
      (row[transportIdx] ?? "").toLowerCase() === input.transport
    ) {
      matchRow = i + 1;
      break;
    }
  }

  const sheets = await getGoogleSheetsClient();
  if (matchRow) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range: `availability!${columnLetter(capIdx + 1)}${matchRow}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [[String(input.capacity)]] },
    });
    return;
  }

  await appendSheetRows("availability", [
    [input.date, input.packageSlug, input.transport, String(input.capacity), ""],
  ]);
}

export async function deleteAvailabilityOverride(
  date: string,
  packageSlug: string,
  transport: "vip" | "shared",
): Promise<boolean> {
  const rows = await getSheetValues("availability");
  if (rows.length < 2) return false;

  const headers = rows[0].map((h) => h.toLowerCase());
  const dateIdx = headers.indexOf("date");
  const pkgIdx = headers.indexOf("package_slug");
  const transportIdx = headers.indexOf("transport");

  const kept: string[][] = [rows[0]];
  let removed = false;
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const match =
      sheetDateIso(row[dateIdx]) === date &&
      row[pkgIdx] === packageSlug &&
      (row[transportIdx] ?? "").toLowerCase() === transport;
    if (match) {
      removed = true;
      continue;
    }
    kept.push(row);
  }
  if (!removed) return false;

  const sheets = await getGoogleSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `availability!A1:Z${Math.max(kept.length, 2)}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: kept },
  });
  return true;
}

function columnLetter(index: number): string {
  let n = index;
  let s = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}