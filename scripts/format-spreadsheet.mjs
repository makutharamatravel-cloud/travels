/**
 * Makes the Google Sheet easier to read: README guide, tab order, header style, freeze, banding.
 * Run: node scripts/format-spreadsheet.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { JWT } from "google-auth-library";
import { google } from "googleapis";
import { normHeader } from "./lib/packages-columns.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  }
}

const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
const keyRel = (process.env.GOOGLE_APPLICATION_CREDENTIALS ?? "./.secrets/google-service-account.json").replace(
  /^\.\//,
  "",
);
const keyFile = path.join(root, keyRel);
const credentials = JSON.parse(fs.readFileSync(keyFile, "utf8"));
const auth = new JWT({
  email: credentials.client_email,
  key: credentials.private_key,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const sheets = google.sheets({ version: "v4", auth });

/** First tab = guide; then ops; hide legacy. */
const TAB_ORDER = [
  "README",
  "packages",
  "availability",
  "orders",
  "order_lines",
  "settings",
  "destinations",
  "characters",
  "inquiries",
  "guest_feedback",
  "vehicles",
  "guides",
  "package_price_tiers",
];

const HIDE_TABS = new Set(["pandawa brothers"]);

const FORMAT_TABS = new Set([
  "packages",
  "characters",
  "settings",
  "orders",
  "order_lines",
  "availability",
  "destinations",
  "inquiries",
  "guest_feedback",
  "vehicles",
  "guides",
  "package_price_tiers",
]);

const CHARCOAL = { red: 0.172, green: 0.157, blue: 0.141 };
const GOLD = { red: 0.788, green: 0.659, blue: 0.298 };
const PARCHMENT = { red: 0.961, green: 0.941, blue: 0.902 };
const WHITE = { red: 1, green: 1, blue: 1 };

async function buildReadme() {
  const values = [
    ["MAKUTHARAMA TRAVEL — WEBSITE DATABASE"],
    ["Jangan ubah nama kolom baris 1. Kelola isi lewat Admin (/admin) atau baris data di bawah header."],
    [""],
    ["TAB", "FUNGSI", "ADMIN / CATATAN"],
    ["packages", "Paket tur (harga, durasi, foto)", "Admin → Packages"],
    ["availability", "Hari dibuka + kursi/jam + jam jemput", "Admin → Capacity (kalender)"],
    ["orders", "Pesanan dari website", "Admin → Orders"],
    ["order_lines", "Detail tamu per paket & tanggal", "Ikut order_id"],
    ["settings", "Key–value (kurs, bahasa, template kursi)", "Admin → Settings / Languages"],
    ["destinations", "Kota di peta destinasi", "Admin → Destinations"],
    ["characters", "Wayang / karakter", "Admin → Wayang"],
    ["inquiries", "Form contact", "Admin → Inquiries"],
    ["guest_feedback", "Review tamu", "Admin → Reviews"],
    ["vehicles", "Armada VIP/shared", "Admin → Fleet"],
    ["guides", "Pemandu", "Admin → Fleet"],
    ["package_price_tiers", "Harga grup IDR per paket", "Admin → Prices → Tier IDR"],
    [""],
    ["AVAILABILITY — KOLOM"],
    ["date", "YYYY-MM-DD"],
    ["package_slug", "Sama seperti packages.slug"],
    ["transport", "shared atau vip"],
    ["capacity", "Kursi per jam jemput"],
    ["departure_times", "08:00,09:00,13:00,14:00 (opsional)"],
    ["booked", "Kosongkan — website hitung dari orders"],
    [""],
    ["Tanpa baris di availability untuk tanggal X → website = 0 slot (tutup)."],
    ["Repo: docs/SPREADSHEET.md · Audit: node scripts/audit-spreadsheet.mjs"],
  ];
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: "README!A1",
    valueInputOption: "USER_ENTERED",
    requestBody: { values },
  });
}

function sheetByTitle(meta, title) {
  return meta.data.sheets?.find((s) => s.properties?.title === title);
}

function requestsForTab(sheetId, title, colCount) {
  const cols = Math.max(colCount, 4);
  const reqs = [];

  reqs.push({
    repeatCell: {
      range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: cols },
      cell: {
        userEnteredFormat: {
          backgroundColor: CHARCOAL,
          textFormat: { bold: true, foregroundColor: WHITE, fontSize: 10 },
          horizontalAlignment: "CENTER",
          verticalAlignment: "MIDDLE",
        },
      },
      fields:
        "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment)",
    },
  });

  reqs.push({
    updateSheetProperties: {
      properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
      fields: "gridProperties.frozenRowCount",
    },
  });

  reqs.push({
    addBanding: {
      bandedRange: {
        range: { sheetId, startRowIndex: 1, endRowIndex: 500, startColumnIndex: 0, endColumnIndex: cols },
        rowProperties: {
          firstBandColor: WHITE,
          secondBandColor: PARCHMENT,
        },
      },
    },
  });

  reqs.push({
    setBasicFilter: {
      filter: {
        range: { sheetId, startRowIndex: 0, endRowIndex: 500, startColumnIndex: 0, endColumnIndex: cols },
      },
    },
  });

  reqs.push({
    updateDimensionProperties: {
      range: { sheetId, dimension: "COLUMNS", startIndex: 0, endIndex: cols },
      properties: { pixelSize: title === "settings" ? 220 : 140 },
      fields: "pixelSize",
    },
  });

  if (title === "settings") {
    reqs.push({
      updateDimensionProperties: {
        range: { sheetId, dimension: "COLUMNS", startIndex: 0, endIndex: 1 },
        properties: { pixelSize: 200 },
        fields: "pixelSize",
      },
    });
  }

  return reqs;
}

const PACKAGE_COL_WIDTH = {
  slug: 168,
  title_en: 240,
  title_id: 240,
  price_display: 108,
  price_compare_at: 120,
  discount_percent: 96,
  rating: 72,
  review_count: 96,
  duration_bucket: 108,
  duration_label: 112,
  location: 128,
  day_type: 100,
  badge: 108,
  price_note: 128,
  description_en: 360,
  description_id: 360,
  features: 280,
  features_id: 280,
  popular: 80,
  popular_rank: 96,
  active: 72,
  cta: 112,
  cta_id: 112,
  hero_image_url: 220,
};

const PACKAGE_WRAP_COLS = new Set([
  "description_en",
  "description_id",
  "features",
  "features_id",
  "hero_image_url",
  "price_note",
]);

function packagesFormatExtras(sheetId, headerRow) {
  const reqs = [];
  const cols = headerRow.length;
  if (cols === 0) return reqs;

  for (let i = 0; i < cols; i++) {
    const key = normHeader(headerRow[i]);
    const pixelSize = PACKAGE_COL_WIDTH[key] ?? 140;
    reqs.push({
      updateDimensionProperties: {
        range: { sheetId, dimension: "COLUMNS", startIndex: i, endIndex: i + 1 },
        properties: { pixelSize },
        fields: "pixelSize",
      },
    });
    if (PACKAGE_WRAP_COLS.has(key)) {
      reqs.push({
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: 1,
            endRowIndex: 500,
            startColumnIndex: i,
            endColumnIndex: i + 1,
          },
          cell: {
            userEnteredFormat: { wrapStrategy: "WRAP", verticalAlignment: "TOP" },
          },
          fields: "userEnteredFormat(wrapStrategy,verticalAlignment)",
        },
      });
    }
  }

  reqs.push({
    updateDimensionProperties: {
      range: { sheetId, dimension: "ROWS", startIndex: 0, endIndex: 1 },
      properties: { pixelSize: 40 },
      fields: "pixelSize",
    },
  });

  return reqs;
}

function readmeFormatRequests(sheetId) {
  return [
    {
      mergeCells: {
        range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 4 },
        mergeType: "MERGE_ALL",
      },
    },
    {
      repeatCell: {
        range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 4 },
        cell: {
          userEnteredFormat: {
            backgroundColor: CHARCOAL,
            textFormat: { bold: true, fontSize: 14, foregroundColor: WHITE },
            horizontalAlignment: "CENTER",
          },
        },
        fields: "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment)",
      },
    },
    {
      repeatCell: {
        range: { sheetId, startRowIndex: 3, endRowIndex: 4, startColumnIndex: 0, endColumnIndex: 3 },
        cell: {
          userEnteredFormat: {
            backgroundColor: GOLD,
            textFormat: { bold: true, foregroundColor: CHARCOAL },
          },
        },
        fields: "userEnteredFormat(backgroundColor,textFormat)",
      },
    },
    {
      repeatCell: {
        range: { sheetId, startRowIndex: 16, endRowIndex: 17, startColumnIndex: 0, endColumnIndex: 2 },
        cell: {
          userEnteredFormat: {
            backgroundColor: PARCHMENT,
            textFormat: { bold: true },
          },
        },
        fields: "userEnteredFormat(backgroundColor,textFormat)",
      },
    },
    {
      updateSheetProperties: {
        properties: { sheetId, gridProperties: { frozenRowCount: 0 } },
        fields: "gridProperties.frozenRowCount",
      },
    },
    {
      updateDimensionProperties: {
        range: { sheetId, dimension: "COLUMNS", startIndex: 0, endIndex: 1 },
        properties: { pixelSize: 160 },
        fields: "pixelSize",
      },
    },
    {
      updateDimensionProperties: {
        range: { sheetId, dimension: "COLUMNS", startIndex: 1, endIndex: 2 },
        properties: { pixelSize: 280 },
        fields: "pixelSize",
      },
    },
    {
      updateDimensionProperties: {
        range: { sheetId, dimension: "COLUMNS", startIndex: 2, endIndex: 3 },
        properties: { pixelSize: 320 },
        fields: "pixelSize",
      },
    },
  ];
}

function columnLetter(index) {
  let n = index;
  let s = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

const META_FIELDS =
  "sheets(properties(title,sheetId,hidden,index),bandedRanges(bandedRangeId),basicFilter)";

async function fetchMeta() {
  return sheets.spreadsheets.get({ spreadsheetId, fields: META_FIELDS });
}

async function runBatch(requestList) {
  const chunk = 80;
  for (let i = 0; i < requestList.length; i += chunk) {
    const slice = requestList.slice(i, i + chunk);
    if (slice.length === 0) continue;
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: slice },
    });
  }
}

/** Safe to re-run: strips zebra rows + filters before re-applying. */
function cleanupSheetDecor(sheetList) {
  const out = [];
  for (const sheet of sheetList) {
    const sheetId = sheet.properties?.sheetId;
    if (sheetId == null) continue;
    if (sheet.basicFilter) {
      out.push({ clearBasicFilter: { sheetId } });
    }
    for (const band of sheet.bandedRanges ?? []) {
      if (band.bandedRangeId != null) {
        out.push({ deleteBanding: { bandedRangeId: band.bandedRangeId } });
      }
    }
  }
  return out;
}

// --- ensure README tab exists ---
let meta = await fetchMeta();
if (!sheetByTitle(meta, "README")) {
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ addSheet: { properties: { title: "README", index: 0 } } }] },
  });
  meta = await fetchMeta();
}

await buildReadme();
meta = await fetchMeta();

const cleanup = cleanupSheetDecor(meta.data.sheets ?? []);
if (cleanup.length > 0) {
  await runBatch(cleanup);
}

const allSheets = meta.data.sheets ?? [];
const requests = [];

// Hide legacy tabs
for (const s of allSheets) {
  const title = s.properties?.title ?? "";
  if (HIDE_TABS.has(title.toLowerCase())) {
    requests.push({
      updateSheetProperties: {
        properties: { sheetId: s.properties.sheetId, hidden: true },
        fields: "hidden",
      },
    });
  }
}

// Reorder known tabs
TAB_ORDER.forEach((title, index) => {
  const sheet = sheetByTitle(meta, title);
  if (!sheet?.properties?.sheetId) return;
  requests.push({
    updateSheetProperties: {
      properties: { sheetId: sheet.properties.sheetId, index },
      fields: "index",
    },
  });
});

// Format data tabs (skip if banding already exists we might duplicate - clear first is hard; addBanding fails if exists)
// Use try/catch per tab or delete banding first - simpler: only repeatCell + freeze + filter, skip banding if error

for (const title of FORMAT_TABS) {
  const sheet = sheetByTitle(meta, title);
  if (!sheet?.properties?.sheetId) continue;
  const sheetId = sheet.properties.sheetId;
  const headerRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${title}!A1:ZZ1`,
  });
  const headerRow = headerRes.data.values?.[0] ?? [];
  const colCount = headerRow.length || 6;
  requests.push(...requestsForTab(sheetId, title, colCount));
  if (title === "packages") {
    requests.push(...packagesFormatExtras(sheetId, headerRow));
  }
}

const readme = sheetByTitle(meta, "README");
const readmeRequests =
  readme?.properties?.sheetId != null ? readmeFormatRequests(readme.properties.sheetId) : [];

await runBatch(requests);

if (readmeRequests.length > 0) {
  try {
    await runBatch(readmeRequests);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("merge")) {
      await runBatch(readmeRequests.filter((r) => !r.mergeCells));
    } else {
      throw err;
    }
  }
}

console.log("Format applied (safe to run again):");
console.log("- README guide (tab pertama)");
console.log("- Header gelap + baris zebra + filter + freeze row 1");
console.log("- Tab legacy disembunyikan (Pandawa Brothers)");
console.log("- Urutan tab: packages, availability, orders, …");
console.log("\nRefresh Google Sheets di browser.");