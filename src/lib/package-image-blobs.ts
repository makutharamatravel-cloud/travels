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
import { bustSheetTabCache, readSheetTabCached } from "@/lib/sheets/sheet-store-cache";
import { getSheetValues } from "@/lib/sheets/append";
import { withSheetRetries } from "@/lib/sheets/sheet-retry";

const TAB = "package_image_blobs";
const HEADERS = ["id", "seq", "mime", "data"] as const;
/** Stay under the 50,000 character Google Sheets cell limit. */
const CHUNK = 40_000;

function missingTab(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err);
  return /unable to parse range|not found|Requested entity was not found/i.test(text);
}

async function readRows(): Promise<string[][]> {
  try {
    return await getSheetValues(TAB);
  } catch (err) {
    if (missingTab(err)) return [];
    throw err;
  }
}

async function writeRows(rows: string[][], previousLength: number): Promise<void> {
  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const endRow = Math.max(rows.length, 1);
  await withSheetRetries(`write ${TAB}`, () =>
    sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${TAB}'!A1:D${endRow}`,
      valueInputOption: "RAW",
      requestBody: { values: rows },
    }),
  );
  if (previousLength > rows.length) {
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: `'${TAB}'!A${rows.length + 1}:D${previousLength}`,
    });
  }
  bustSheetTabCache(TAB);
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

async function replaceIds(match: (id: string) => boolean, additions: string[][]): Promise<void> {
  await ensureSpreadsheetTab(TAB, HEADERS);
  const all = await readRows();
  const header = HEADERS.map((cell) => cell);
  const kept = all.slice(1).filter((row) => {
    const id = String(row[0] ?? "").trim();
    return id && !match(id);
  });
  const next = [header, ...kept, ...additions];
  await writeRows(next, all.length);
}

/** Persist the bytes where Vercel can still serve them after the request ends. */
export async function storePackageUpload(slug: string, buffer: Buffer, ext: string): Promise<string> {
  const { filename, publicPath } = allocatePackageUpload(slug, ext);
  tryWritePackageUploadFile(publicPath, buffer);
  try {
    await replaceIds((id) => id === filename, chunksFor(filename, mimeForExtension(ext), buffer));
  } catch (err) {
    unlinkPublicJourneyImage(publicPath);
    throw err;
  }
  return publicPath;
}

export async function readPackageImageBlob(
  filename: string,
): Promise<{ mime: string; buffer: Buffer } | null> {
  let rows: string[][] = [];
  try {
    rows = await readSheetTabCached(TAB);
  } catch (err) {
    if (missingTab(err)) return null;
    throw err;
  }
  const parts = rows
    .slice(1)
    .filter((row) => String(row[0] ?? "").trim() === filename)
    .map((row) => ({
      seq: Number.parseInt(String(row[1] ?? "0"), 10) || 0,
      mime: String(row[2] ?? "").trim(),
      data: String(row[3] ?? ""),
    }))
    .sort((a, b) => a.seq - b.seq);
  if (parts.length === 0) return null;
  const mime = parts.find((part) => part.mime)?.mime || "application/octet-stream";
  return { mime, buffer: Buffer.from(parts.map((part) => part.data).join(""), "base64") };
}

export async function deletePackageImageBlob(publicPath: string): Promise<void> {
  const filename = uploadFilename(publicPath);
  if (!filename) return;
  try {
    await replaceIds((id) => id === filename, []);
  } catch (err) {
    if (missingTab(err)) return;
    throw err;
  }
}

export async function deletePackageImageBlobsForSlug(slug: string): Promise<void> {
  const prefix = `${slug}--`;
  try {
    await replaceIds((id) => id.startsWith(prefix), []);
  } catch (err) {
    if (missingTab(err)) return;
    throw err;
  }
}
