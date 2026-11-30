/**
 * Seed / refresh temporary demo data in Google Sheets (vehicles, guides, settings, packages ID, availability samples).
 * Does not wipe orders or characters.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { google } from "googleapis";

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
const auth = new google.auth.GoogleAuth({
  keyFile,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const sheets = google.sheets({ version: "v4", auth });

async function ensureTab(title) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  if (meta.data.sheets?.some((s) => s.properties?.title === title)) return;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ addSheet: { properties: { title } } }] },
  });
}

function padRow(row, len) {
  const out = [...row];
  while (out.length < len) out.push("");
  return out.slice(0, len);
}

function ensureColumns(header, names) {
  const h = [...header];
  for (const name of names) {
    if (!h.some((x) => String(x).toLowerCase() === name.toLowerCase())) {
      h.push(name);
    }
  }
  return h;
}

function colIndex(header, name) {
  return header.findIndex((h) => String(h).toLowerCase() === name.toLowerCase());
}

// --- vehicles & guides ---
await ensureTab("vehicles");
await sheets.spreadsheets.values.update({
  spreadsheetId,
  range: "vehicles!A1:E10",
  valueInputOption: "USER_ENTERED",
  requestBody: {
    values: [
      ["id", "name", "type", "capacity", "active"],
      ["vip-1", "Toyota Alphard A", "vip", "6", "TRUE"],
      ["vip-2", "Toyota Alphard B", "vip", "6", "TRUE"],
      ["shared-1", "Toyota Innova Reborn", "shared", "7", "TRUE"],
      ["shared-2", "Toyota Avanza Shared", "shared", "6", "TRUE"],
    ],
  },
});

await ensureTab("guides");
await sheets.spreadsheets.values.update({
  spreadsheetId,
  range: "guides!A1:D10",
  valueInputOption: "RAW",
  requestBody: {
    values: [
      ["id", "name", "phone", "active"],
      ["guide-1", "Andi Wijaya", "62811110001", "TRUE"],
      ["guide-2", "Beni Kusuma", "62811110002", "TRUE"],
      ["guide-3", "Citra Maharani", "62811110003", "TRUE"],
    ],
  },
});

// --- settings ---
await ensureTab("settings");
await sheets.spreadsheets.values.update({
  spreadsheetId,
  range: "settings!A1",
  valueInputOption: "USER_ENTERED",
  requestBody: {
    values: [
      ["key", "value"],
      ["site_name", "The Grand Voyage"],
      ["studio_name", "Makutharama Puppet Studio"],
      ["currency", "USD"],
      ["contact_email", "hello@makutharama.com"],
      ["default_locale", "en"],
      ["shared_guests_per_day", "12"],
      ["vip_cars_per_day", "3"],
      ["usd_to_idr_rate", "16000"],
      ["pickup_default", "Makutharama Puppet Studio, Jakarta"],
    ],
  },
});

// --- inquiries header only ---
await ensureTab("inquiries");
await sheets.spreadsheets.values.update({
  spreadsheetId,
  range: "inquiries!A1",
  valueInputOption: "USER_ENTERED",
  requestBody: { values: [["created_at", "name", "email", "phone", "message", "locale", "status"]] },
});
const inqRes = await sheets.spreadsheets.values.get({ spreadsheetId, range: "inquiries!A2:G20" });
const inqRows = inqRes.data.values ?? [];
const hasDemoInquiry = inqRows.some((r) => r[1] === "Demo Visitor");
if (!hasDemoInquiry) {
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: "inquiries!A:G",
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: {
      values: [
        [
          new Date().toISOString(),
          "Demo Visitor",
          "demo-visitor@example.com",
          "62811110099",
          "SAMPLE: VIP car for December tour — boleh dihapus.",
          "en",
          "new",
        ],
      ],
    },
  });
}

// --- packages + Indonesian columns ---
const pkgRes = await sheets.spreadsheets.values.get({ spreadsheetId, range: "packages!A1:Z20" });
const pkgValues = pkgRes.data.values ?? [];
if (pkgValues.length > 0) {
  let header = pkgValues[0].map((h) => String(h).trim());
  header = ensureColumns(header, ["title_id", "description_id", "features_id", "cta_id"]);
  const idData = {
    "jakarta-half-day": {
      title_id: "Tur Setengah Hari Jakarta",
      description_id:
        "Rute setengah hari (privat atau shared) ke sorotan Jakarta, diakhiri kunjungan Makutharama Puppet Studio dengan cerita karakter wayang.",
      features_id: "Pemandu privat|Kunjungan studio|Perhentian museum",
      cta_id: "Pesan",
    },
    "jakarta-full-day": {
      title_id: "Tur Seharian Jakarta",
      description_id:
        "Perjalanan seharian Jakarta: museum, suasana Kota Tua, makan siang, dan kunjungan studio wayang tanpa terburu-buru.",
      features_id: "Pemandu seharian|Makan siang & tiket masuk|Semua biaya masuk",
      cta_id: "Pesan",
    },
  };

  const out = [header];
  for (let i = 1; i < pkgValues.length; i++) {
    const row = padRow(pkgValues[i], header.length);
    const slugIdx = colIndex(header, "slug");
    const slug = slugIdx >= 0 ? row[slugIdx] : "";
    const id = idData[slug];
    if (id) {
      row[colIndex(header, "title_id")] = id.title_id;
      row[colIndex(header, "description_id")] = id.description_id;
      row[colIndex(header, "features_id")] = id.features_id;
      row[colIndex(header, "cta_id")] = id.cta_id;
    }
    out.push(row);
  }

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: "packages!A1",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: out },
  });
}

// --- availability samples (next week) ---
await ensureTab("availability");
const today = new Date();
function addDays(n) {
  const d = new Date(today);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
await sheets.spreadsheets.values.update({
  spreadsheetId,
  range: "availability!A1",
  valueInputOption: "USER_ENTERED",
  requestBody: {
    values: [
      ["date", "package_slug", "transport", "capacity", "booked"],
      [addDays(3), "jakarta-full-day", "vip", "2", ""],
      [addDays(7), "jakarta-half-day", "shared", "8", ""],
      [addDays(14), "jakarta-full-day", "shared", "10", ""],
    ],
  },
});

// --- optional demo order (only if sheet has header row only) ---
const ordRes = await sheets.spreadsheets.values.get({ spreadsheetId, range: "orders!A1:O20" });
const ordRows = ordRes.data.values ?? [];
const demoId = "ORD-DEMO-SAMPLE";
const hasDemo = ordRows.some((r, i) => i > 0 && r[0] === demoId);
if (!hasDemo && ordRows.length >= 1) {
  const tourDate = addDays(10);
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: "orders!A:O",
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: {
      values: [
        [
          demoId,
          new Date().toISOString(),
          "confirmed",
          "Demo Guest (Sample)",
          "6281234567890",
          "demo@makutharama.com",
          "Hotel Indonesia Kempinski",
          "vip",
          "jakarta-full-day",
          "285",
          "Internal demo row — boleh dihapus",
          "",
          "demo-seed-001",
          "vip-1",
          "guide-2",
        ],
      ],
    },
  });
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: "order_lines!A:E",
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: {
      values: [[demoId, "jakarta-full-day", tourDate, "2", "570"]],
    },
  });
}

console.log("Seed demo data OK:");
console.log("- vehicles (4), guides (3), settings, inquiries header");
console.log("- packages Indonesian columns where slugs match");
console.log("- availability sample overrides (3 rows)");
if (!hasDemo) console.log("- demo order", demoId, "(confirmed, vehicle+guide assigned)");