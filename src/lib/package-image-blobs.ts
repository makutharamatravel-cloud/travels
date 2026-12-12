import "server-only";

import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import {
  allocatePackageUpload,
  mimeForExtension,
  tryWritePackageUploadFile,
  unlinkPublicJourneyImage,
  uploadFilename,
} from "@/lib/package-images";
import { ensureSpreadsheetTab } from "@/lib/sheets/ensure-tab";
import { getSheetValues } from "@/lib/sheets/append";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";
import { withSheetRetries } from "@/lib/sheets/sheet-retry";

const TAB = "package_image_blobs";
const HEADERS = ["id", "seq", "mime", "data"] as const;
/** Stay under the 50,000 character Google Sheets cell limit. */
const CHUNK = 40_000;

function missingTab(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err);
  return /unable to parse range|not found|Requested entity was not found/i.test(text);
}

function chunksFor(id: string, mime: string, buffer: Buffer): string[][] {
  const encoded = buffer.toString("base64");
  const rows: string[][] = [];
  let seq = 0;
  for (let i = 0; i < encoded.length; i += CHUNK) {
    rows.push([id, String(seq), mime, encoded.slice(i, i + CHUNK)]);
    seq += 1;
  }
  if (rows.length === 0) rows.push([id, "0", mime, ""]);
  return rows;
}

async function sheetId(): Promise<number> {
  const sheets = await getGoogleSheetsClient();
  const meta = await sheets.spreadsheets.get({
    spreadsheetId: getSpreadsheetId(),
    fields: "sheets.properties(title,sheetId)",
  });
  const id = meta.data.sheets?.find((sheet) => sheet.properties?.title === TAB)?.properties?.sheetId;
  if (id == null) throw new Error(`Tab ${TAB} tidak ada.`);
  return id;
}

async function idRows(): Promise<string[][]> {
  try {
    const sheets = await getGoogleSheetsClient();
    const res = await withSheetRetries(`read ${TAB} ids`, () =>
      sheets.spreadsheets.values.get({
        spreadsheetId: getSpreadsheetId(),
        range: `'${TAB}'!A:C`,
      }),
    );
    return (res.data.values ?? []) as string[][];
  } catch (err) {
    if (missingTab(err)) return [];
    throw err;
  }
}

/** Append only the new photo. Rewriting the whole tab fails once the stored photos get large. */
async function appendChunks(rows: string[][]): Promise<void> {
  if (rows.length === 0) return;
  await ensureSpreadsheetTab(TAB, HEADERS);
  const sheets = await getGoogleSheetsClient();
  await withSheetRetries(`append ${TAB}`, () =>
    sheets.spreadsheets.values.append({
      spreadsheetId: getSpreadsheetId(),
      range: `'${TAB}'!A:D`,
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: rows },
    }),
  );
  bustSheetTabCache(TAB);
}

async function deleteMatchingRows(match: (id: string) => boolean): Promise<void> {
  await ensureSpreadsheetTab(TAB, HEADERS);
  const rows = await idRows();
  const indexes: number[] = [];
  for (let i = 1; i < rows.length; i++) {
    const id = String(rows[i]?.[0] ?? "").trim();
    if (id && match(id)) indexes.push(i);
  }
  if (indexes.length === 0) return;

  const id = await sheetId();
  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const requests = indexes
    .sort((a, b) => b - a)
    .map((startIndex) => ({
      deleteDimension: {
        range: {
          sheetId: id,
          dimension: "ROWS" as const,
          startIndex,
          endIndex: startIndex + 1,
        },
      },
    }));

  for (let i = 0; i < requests.length; i += 100) {
    const chunk = requests.slice(i, i + 100);
    await withSheetRetries(`delete ${TAB} rows`, () =>
      sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: { requests: chunk },
      }),
    );
  }
  bustSheetTabCache(TAB);
}

function uploadNameFromCell(raw: string): string | null {
  const name = (raw.split("?")[0] ?? "").split("/").pop()?.trim() ?? "";
  return name.includes("--") ? name : null;
}

/** Drop blob rows that no package still points at, so new uploads stay small. */
async function pruneUnreferencedBlobs(): Promise<void> {
  const rows = await idRows();
  if (rows.length < 2) return;
  let packages: string[][] = [];
  try {
    packages = await getSheetValues("packages");
  } catch {
    return;
  }
  const headers = (packages[0] ?? []).map((cell) => String(cell ?? "").trim().toLowerCase());
  const heroIdx = headers.indexOf("hero_image_url");
  const galleryIdx = headers.indexOf("gallery_image_urls");
  const referenced = new Set<string>();
  for (let i = 1; i < packages.length; i++) {
    const row = packages[i] ?? [];
    for (const cell of [heroIdx >= 0 ? row[heroIdx] : "", galleryIdx >= 0 ? row[galleryIdx] : ""]) {
      for (const part of String(cell ?? "").split("|")) {
        const name = uploadNameFromCell(part.trim());
        if (name) referenced.add(name);
      }
    }
  }
  const stale = new Set<string>();
  for (let i = 1; i < rows.length; i++) {
    const id = String(rows[i]?.[0] ?? "").trim();
    if (id && !referenced.has(id)) stale.add(id);
  }
  if (stale.size === 0) return;
  await deleteMatchingRows((id) => stale.has(id));
}

/** Persist the bytes where Vercel can still serve them after the request ends. */
export async function storePackageUpload(slug: string, buffer: Buffer, ext: string): Promise<string> {
  const { filename, publicPath } = allocatePackageUpload(slug, ext);
  tryWritePackageUploadFile(publicPath, buffer);
  try {
    await pruneUnreferencedBlobs();
    await appendChunks(chunksFor(filename, mimeForExtension(ext), buffer));
  } catch (err) {
    unlinkPublicJourneyImage(publicPath);
    throw err;
  }
  return publicPath;
}

export async function readPackageImageBlob(
  filename: string,
): Promise<{ mime: string; buffer: Buffer } | null> {
  const rows = await idRows();
  const parts = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row, index }) => index > 0 && String(row[0] ?? "").trim() === filename)
    .map(({ row, index }) => ({
      sheetRow: index + 1,
      seq: Number.parseInt(String(row[1] ?? "0"), 10) || 0,
      mime: String(row[2] ?? "").trim(),
    }))
    .sort((a, b) => a.seq - b.seq);
  if (parts.length === 0) return null;

  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const data: string[] = [];
  for (let i = 0; i < parts.length; i += 40) {
    const slice = parts.slice(i, i + 40);
    const res = await withSheetRetries(`read ${TAB} bytes`, () =>
      sheets.spreadsheets.values.batchGet({
        spreadsheetId,
        ranges: slice.map((part) => `'${TAB}'!D${part.sheetRow}`),
      }),
    );
    for (const range of res.data.valueRanges ?? []) {
      data.push(String(range.values?.[0]?.[0] ?? ""));
    }
  }
  const mime = parts.find((part) => part.mime)?.mime || "application/octet-stream";
  return { mime, buffer: Buffer.from(data.join(""), "base64") };
}

export async function deletePackageImageBlob(publicPath: string): Promise<void> {
  const filename = uploadFilename(publicPath);
  if (!filename) return;
  try {
    await deleteMatchingRows((id) => id === filename);
  } catch (err) {
    if (missingTab(err)) return;
    throw err;
  }
}

export async function deletePackageImageBlobsForSlug(slug: string): Promise<void> {
  const prefix = `${slug}--`;
  try {
    await deleteMatchingRows((id) => id.startsWith(prefix));
  } catch (err) {
    if (missingTab(err)) return;
    throw err;
  }
}
