import type { Locale } from "@/i18n/config";
import type { TourGuestReview } from "@/lib/tours/itinerary-types";
import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { getCachedSheetValues } from "@/lib/sheets/cached";
import { getSheetValues } from "@/lib/sheets/append";
import { maxColumnCount, sheetClearTailRange, sheetWriteRange } from "@/lib/sheets/range";
import { bustSheetTabCache } from "@/lib/sheets/sheet-store-cache";
import {
  feedbackRowKey,
  type GuestFeedbackAdminRow,
  type GuestFeedbackDeleteKey,
  type GuestFeedbackRow,
} from "@/lib/sheets/guest-feedback-id";

export type { GuestFeedbackAdminRow, GuestFeedbackDeleteKey, GuestFeedbackRow } from "@/lib/sheets/guest-feedback-id";
export { feedbackRowKey } from "@/lib/sheets/guest-feedback-id";

const TAB = "guest_feedback";

const HIDDEN = new Set(["rejected", "spam", "hidden"]);

function formatReviewDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function mapRowAdmin(row: string[], idx: (name: string) => number): GuestFeedbackAdminRow | null {
  const tourSlug = row[idx("tour_slug")]?.trim() ?? "";
  const name = row[idx("name")]?.trim() ?? "";
  const body = row[idx("body")]?.trim() ?? "";
  const rating = Number.parseInt(row[idx("rating")] ?? "", 10);
  if (!tourSlug || !name || !body || !Number.isFinite(rating)) return null;

  const status = (row[idx("status")] ?? "new").trim().toLowerCase() || "new";

  return {
    id: row[idx("id")]?.trim() || `${tourSlug}-${row[idx("created_at")]}`,
    createdAt: row[idx("created_at")]?.trim() ?? "",
    tourSlug,
    rating: Math.min(5, Math.max(1, rating)),
    name,
    body,
    status,
    email: row[idx("email")]?.trim() ?? "",
    tourDate: row[idx("tour_date")]?.trim() ?? "",
    locale: row[idx("locale")]?.trim() ?? "",
  };
}

function mapRowPublic(row: string[], idx: (name: string) => number): GuestFeedbackRow | null {
  const item = mapRowAdmin(row, idx);
  if (!item || HIDDEN.has(item.status)) return null;
  return {
    id: item.id,
    createdAt: item.createdAt,
    tourSlug: item.tourSlug,
    rating: item.rating,
    name: item.name,
    body: item.body,
    status: item.status,
  };
}

export async function listGuestFeedbackByTour(tourSlug: string): Promise<GuestFeedbackRow[]> {
  let rows: string[][] = [];
  try {
    rows = await getCachedSheetValues("guest_feedback");
  } catch {
    return [];
  }
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => String(h ?? "").trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name);

  return rows
    .slice(1)
    .map((row) => mapRowPublic(row, idx))
    .filter((row): row is GuestFeedbackRow => row !== null && row.tourSlug === tourSlug)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listGuestFeedbackAdmin(options?: {
  fresh?: boolean;
}): Promise<GuestFeedbackAdminRow[]> {
  if (options?.fresh) {
    bustSheetTabCache(TAB);
  }
  let rows: string[][] = [];
  try {
    rows = options?.fresh
      ? await getSheetValues(TAB)
      : await getCachedSheetValues("guest_feedback");
  } catch {
    return [];
  }
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => String(h ?? "").trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name);

  return rows
    .slice(1)
    .map((row) => mapRowAdmin(row, idx))
    .filter((row): row is GuestFeedbackAdminRow => row !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function syntheticFeedbackId(row: string[], headers: string[]): string {
  const idx = (name: string) => headers.indexOf(name);
  const tourSlug = (row[idx("tour_slug")] ?? "").trim();
  const createdAt = (row[idx("created_at")] ?? "").trim();
  return `${tourSlug}-${createdAt}`;
}

function rowMatchesFeedbackId(
  row: string[],
  headers: string[],
  targetId: string,
  createdAt?: string,
): boolean {
  const idIdx = headers.indexOf("id");
  const createdIdx = headers.indexOf("created_at");
  const needle = targetId.trim().toLowerCase();
  const createdNeedle = createdAt?.trim() ?? "";

  if (createdNeedle && createdIdx >= 0) {
    const rowCreated = (row[createdIdx] ?? "").trim();
    if (rowCreated !== createdNeedle) return false;
  }

  const cellId = (idIdx >= 0 ? row[idIdx] : "")?.trim() ?? "";
  if (cellId && cellId.toLowerCase() === needle) return true;
  return syntheticFeedbackId(row, headers).toLowerCase() === needle;
}

export async function updateGuestFeedbackStatus(
  id: string,
  status: string,
  createdAt?: string,
): Promise<boolean> {
  const normalized = status.trim().toLowerCase();
  if (!normalized) return false;

  let rows: string[][];
  try {
    rows = await getSheetValues(TAB);
  } catch {
    return false;
  }
  if (rows.length < 2) return false;

  const header = rows[0].map((h) => String(h ?? "").trim());
  let headers = header.map((h) => h.toLowerCase());
  let statusIdx = headers.indexOf("status");
  if (statusIdx === -1) {
    header.push("status");
    rows[0] = header;
    headers = header.map((h) => h.toLowerCase());
    statusIdx = headers.length - 1;
    for (let i = 1; i < rows.length; i++) {
      while (rows[i].length < header.length) rows[i].push("");
      if (!rows[i][statusIdx]?.trim()) rows[i][statusIdx] = "new";
    }
  }

  let found = false;
  for (let i = 1; i < rows.length; i++) {
    while (rows[i].length < header.length) rows[i].push("");
    if (!rowMatchesFeedbackId(rows[i], headers, id, createdAt)) continue;
    rows[i][statusIdx] = normalized;
    found = true;
    break;
  }
  if (!found) return false;

  try {
    const sheets = await getGoogleSheetsClient();
    await sheets.spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range: sheetWriteRange(TAB, rows),
      valueInputOption: "USER_ENTERED",
      requestBody: { values: rows },
    });
  } catch {
    return false;
  }

  bustSheetTabCache(TAB);
  return true;
}

export async function deleteGuestFeedbackFromSheets(
  keys: GuestFeedbackDeleteKey[],
): Promise<{ deleted: GuestFeedbackDeleteKey[]; failed: GuestFeedbackDeleteKey[] }> {
  const want = new Set(keys.map((k) => feedbackRowKey(k.id, k.createdAt)));
  if (want.size === 0) return { deleted: [], failed: [] };

  const all = await getSheetValues(TAB);
  if (all.length < 1) {
    return { deleted: [], failed: keys };
  }

  const headers = all[0].map((h) => String(h ?? "").trim().toLowerCase());
  const deleted: GuestFeedbackDeleteKey[] = [];
  const kept: string[][] = [all[0].map((h) => String(h ?? "").trim())];

  for (let i = 1; i < all.length; i++) {
    const row = [...all[i]];
    while (row.length < headers.length) row.push("");

    const admin = mapRowAdmin(row, (name) => headers.indexOf(name));
    if (admin) {
      const key = feedbackRowKey(admin.id, admin.createdAt);
      if (want.has(key)) {
        deleted.push({ id: admin.id, createdAt: admin.createdAt });
        continue;
      }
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
    range: sheetWriteRange(TAB, kept),
    valueInputOption: "USER_ENTERED",
    requestBody: { values: kept },
  });

  if (kept.length < all.length) {
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: sheetClearTailRange(TAB, kept.length + 1, all.length, colCount),
    });
  }

  bustSheetTabCache(TAB);

  const deletedKeys = new Set(deleted.map((d) => feedbackRowKey(d.id, d.createdAt)));
  const failed = keys.filter((k) => !deletedKeys.has(feedbackRowKey(k.id, k.createdAt)));
  return { deleted, failed };
}

export function guestFeedbackToReviews(rows: GuestFeedbackRow[], locale: Locale): TourGuestReview[] {
  return rows.map((row) => ({
    id: row.id,
    author: row.name,
    dateLabel: formatReviewDate(row.createdAt, locale),
    rating: row.rating,
    body: row.body,
    verified: true,
  }));
}

/** Combine sheet feedback with package stats and static review cards for the tour page. */
export function mergeTourReviewStats(
  pkg: { rating: number; reviewCount: number },
  staticReviews: readonly TourGuestReview[],
  guestRows: GuestFeedbackRow[],
  locale: Locale,
): { reviews: TourGuestReview[]; rating: number; reviewCount: number } {
  const guestReviews = guestFeedbackToReviews(guestRows, locale);
  const guestCount = guestReviews.length;
  const guestSum = guestReviews.reduce((sum, review) => sum + review.rating, 0);

  const baseCount = pkg.reviewCount > 0 ? pkg.reviewCount : staticReviews.length;
  const baseRating =
    pkg.reviewCount > 0
      ? pkg.rating
      : staticReviews.length > 0
        ? staticReviews.reduce((sum, review) => sum + review.rating, 0) / staticReviews.length
        : pkg.rating;

  const reviewCount = baseCount + guestCount;
  const rating =
    guestCount === 0
      ? baseRating
      : (baseRating * baseCount + guestSum) / Math.max(1, reviewCount);

  const reviews = [...guestReviews, ...staticReviews].slice(0, 24);

  return { reviews, rating, reviewCount };
}