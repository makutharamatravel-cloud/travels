import { addIsoDays } from "@/lib/booking/lead-time";
import { sheetDateIso } from "@/lib/booking/sheet-date";
import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { appendSheetRows, getSheetValues } from "@/lib/sheets/append";
import { getCachedSheetValues } from "@/lib/sheets/cached";
import { maxColumnCount, sheetClearTailRange, sheetWriteRange } from "@/lib/sheets/range";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";

const AVAILABILITY_TAB = "availability";
const MAX_RANGE_DAYS = 90;

function normalizeSlug(value: string): string {
  return String(value ?? "").trim();
}

function normalizeTransport(value: string): "vip" | "shared" {
  return (value ?? "").toLowerCase() === "vip" ? "vip" : "shared";
}

function availabilityMatchKey(
  headers: string[],
  row: string[],
): { date: string; packageSlug: string; transport: "vip" | "shared" } | null {
  const dateIdx = headers.indexOf("date");
  const pkgIdx = headers.indexOf("package_slug");
  const transportIdx = headers.indexOf("transport");
  if (dateIdx < 0 || pkgIdx < 0) return null;
  const date = sheetDateIso(row[dateIdx] ?? "");
  const packageSlug = normalizeSlug(row[pkgIdx] ?? "");
  if (!date || !packageSlug) return null;
  return {
    date,
    packageSlug,
    transport: normalizeTransport(String(row[transportIdx] ?? "")),
  };
}

export type AvailabilityOverride = {
  date: string;
  packageSlug: string;
  transport: "vip" | "shared";
  capacity: number;
  departureTimes?: string;
};

export async function listAvailabilityOverrides(): Promise<AvailabilityOverride[]> {
  const rows = await getCachedSheetValues("availability");
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase());
  const dateIdx = headers.indexOf("date");
  const pkgIdx = headers.indexOf("package_slug");
  const transportIdx = headers.indexOf("transport");
  const capIdx = headers.indexOf("capacity");
  const timesIdx = headers.indexOf("departure_times");

  const out: AvailabilityOverride[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const capacity = Number.parseInt(row[capIdx] ?? "", 10);
    if (!row[dateIdx] || !Number.isFinite(capacity)) continue;
    const transport = (row[transportIdx] ?? "shared").toLowerCase();
    out.push({
      date: sheetDateIso(row[dateIdx]),
      packageSlug: normalizeSlug(row[pkgIdx] ?? ""),
      transport: transport === "vip" ? "vip" : "shared",
      capacity,
      departureTimes: timesIdx >= 0 ? (row[timesIdx] ?? "").trim() : "",
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export function eachAvailabilityDate(start: string, end: string, maxDays = MAX_RANGE_DAYS): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || start > end) return [];
  const out: string[] = [];
  let cur = start;
  while (cur <= end && out.length < maxDays) {
    out.push(cur);
    cur = addIsoDays(cur, 1);
  }
  return out;
}

export async function upsertAvailabilityOverrideRange(input: {
  startDate: string;
  endDate: string;
  packageSlug: string;
  transport: "vip" | "shared";
  capacity: number;
  departureTimes?: string;
}): Promise<number> {
  const dates = eachAvailabilityDate(input.startDate, input.endDate);
  if (dates.length === 0) return 0;

  let rows = await getSheetValues(AVAILABILITY_TAB);
  if (rows.length < 1) {
    rows = [["date", "package_slug", "transport", "capacity", "booked"]];
  }

  const header = rows[0].map((h) => String(h).trim());
  let headers = header.map((h) => h.toLowerCase());
  if (!headers.includes("date")) {
    rows[0] = ["date", "package_slug", "transport", "capacity", "departure_times", "booked"];
    headers = rows[0].map((h) => h.toLowerCase());
  }
  if (!headers.includes("departure_times")) {
    rows[0].push("departure_times");
    headers = rows[0].map((h) => h.toLowerCase());
    for (let i = 1; i < rows.length; i++) {
      while (rows[i].length < headers.length) rows[i].push("");
    }
  }
  const dateIdx = headers.indexOf("date");
  const pkgIdx = headers.indexOf("package_slug");
  const transportIdx = headers.indexOf("transport");
  const capIdx = headers.indexOf("capacity");
  const timesIdx = headers.indexOf("departure_times");

  const key = (date: string) => `${date}|${input.packageSlug}|${input.transport}`;
  const existing = new Map<string, number>();
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    while (row.length < headers.length) row.push("");
    const d = sheetDateIso(row[dateIdx] ?? "");
    const slug = normalizeSlug(row[pkgIdx] ?? "");
    const mode = normalizeTransport(String(row[transportIdx] ?? ""));
    if (d && slug) existing.set(`${d}|${slug}|${mode}`, i);
  }

  for (const date of dates) {
    const mapKey = key(date);
    const found = existing.get(mapKey);
    if (found != null) {
      rows[found][capIdx] = String(input.capacity);
      if (timesIdx >= 0 && input.departureTimes !== undefined) {
        rows[found][timesIdx] = input.departureTimes;
      }
    } else {
      const bookedIdx = headers.indexOf("booked");
      const booked = bookedIdx >= 0 ? "" : undefined;
      const newRow = new Array(headers.length).fill("");
      newRow[dateIdx] = date;
      newRow[pkgIdx] = input.packageSlug;
      newRow[transportIdx] = input.transport;
      newRow[capIdx] = String(input.capacity);
      if (timesIdx >= 0) newRow[timesIdx] = input.departureTimes ?? "";
      if (bookedIdx >= 0) newRow[bookedIdx] = booked ?? "";
      rows.push(newRow);
      existing.set(mapKey, rows.length - 1);
    }
  }

  const sheets = await getGoogleSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `${AVAILABILITY_TAB}!A1:Z${Math.max(rows.length, 2)}`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: rows.map((row) =>
        row.map((cell) => {
          const text = String(cell);
          return /^\d{4}-\d{2}-\d{2}$/.test(text) ? `'${text}` : text;
        }),
      ),
    },
  });

  bustSheetTabCache(AVAILABILITY_TAB);
  return dates.length;
}

export async function upsertAvailabilityOverride(
  input: AvailabilityOverride & { departureTimes?: string },
): Promise<void> {
  const rows = await getSheetValues(AVAILABILITY_TAB);
  if (rows.length < 1) {
    await appendSheetRows(AVAILABILITY_TAB, [
      ["date", "package_slug", "transport", "capacity", "departure_times", "booked"],
      [
        input.date,
        input.packageSlug,
        input.transport,
        String(input.capacity),
        input.departureTimes ?? "",
        "",
      ],
    ]);
    return;
  }

  if (!rows[0].map((h) => String(h).toLowerCase()).includes("departure_times")) {
    rows[0].push("departure_times");
    for (let i = 1; i < rows.length; i++) {
      while (rows[i].length < rows[0].length) rows[i].push("");
    }
  }
  const headers = rows[0].map((h) => String(h).toLowerCase());
  const dateIdx = headers.indexOf("date");
  const pkgIdx = headers.indexOf("package_slug");
  const transportIdx = headers.indexOf("transport");
  const capIdx = headers.indexOf("capacity");
  const timesIdx = headers.indexOf("departure_times");

  let matchRow: number | null = null;
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (
      sheetDateIso(row[dateIdx]) === input.date &&
      normalizeSlug(row[pkgIdx] ?? "") === normalizeSlug(input.packageSlug) &&
      normalizeTransport(String(row[transportIdx] ?? "")) === input.transport
    ) {
      matchRow = i + 1;
      break;
    }
  }

  const sheets = await getGoogleSheetsClient();
  if (matchRow) {
    const rowNum = matchRow;
    if (input.departureTimes !== undefined && timesIdx >= 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId: getSpreadsheetId(),
        range: `${AVAILABILITY_TAB}!${columnLetter(capIdx + 1)}${rowNum}:${columnLetter(timesIdx + 1)}${rowNum}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [[String(input.capacity), input.departureTimes]] },
      });
    } else {
      await sheets.spreadsheets.values.update({
        spreadsheetId: getSpreadsheetId(),
        range: `${AVAILABILITY_TAB}!${columnLetter(capIdx + 1)}${rowNum}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [[String(input.capacity)]] },
      });
    }
    bustSheetTabCache(AVAILABILITY_TAB);
    return;
  }

  await appendSheetRows(AVAILABILITY_TAB, [
    [
      input.date,
      input.packageSlug,
      input.transport,
      String(input.capacity),
      input.departureTimes ?? "",
      "",
    ],
  ]);
}

export async function deleteAvailabilityOverride(
  date: string,
  packageSlug: string,
  transport: "vip" | "shared",
): Promise<boolean> {
  const rows = await getSheetValues(AVAILABILITY_TAB);
  if (rows.length < 2) return false;

  const header = rows[0].map((h) => String(h ?? "").trim());
  const headers = header.map((h) => h.toLowerCase());
  const wantDate = sheetDateIso(date);
  const wantSlug = normalizeSlug(packageSlug);
  const wantTransport = normalizeTransport(transport);

  const kept: string[][] = [header];
  let removed = 0;
  for (let i = 1; i < rows.length; i++) {
    const row = [...rows[i]];
    while (row.length < header.length) row.push("");
    const key = availabilityMatchKey(headers, row);
    if (
      key &&
      key.date === wantDate &&
      key.packageSlug === wantSlug &&
      key.transport === wantTransport
    ) {
      removed += 1;
      continue;
    }
    kept.push(row);
  }
  if (removed === 0) return false;

  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const colCount = maxColumnCount(rows);
  const values = kept.map((row) =>
    row.map((cell) => {
      const text = String(cell);
      return /^\d{4}-\d{2}-\d{2}$/.test(text) ? `'${text}` : text;
    }),
  );

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: sheetWriteRange(AVAILABILITY_TAB, kept),
    valueInputOption: "USER_ENTERED",
    requestBody: { values },
  });

  if (kept.length < rows.length) {
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: sheetClearTailRange(AVAILABILITY_TAB, kept.length + 1, rows.length, colCount),
    });
  }

  bustSheetTabCache(AVAILABILITY_TAB);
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