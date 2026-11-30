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

async function setHeader(tab, headerRow) {
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${tab}!A1`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [headerRow] },
  });
}

await ensureTab("availability");
await setHeader("availability", ["date", "package_slug", "transport", "capacity", "booked"]);

await ensureTab("vehicles");
await setHeader("vehicles", ["id", "name", "type", "capacity", "active"]);
await sheets.spreadsheets.values.update({
  spreadsheetId,
  range: "vehicles!A2:E10",
  valueInputOption: "USER_ENTERED",
  requestBody: {
    values: [
      ["vip-1", "Toyota Alphard A", "vip", "6", "true"],
      ["vip-2", "Toyota Alphard B", "vip", "6", "true"],
      ["shared-1", "Toyota Innova Shared", "shared", "7", "true"],
    ],
  },
});

await ensureTab("guides");
await setHeader("guides", ["id", "name", "phone", "active"]);
await sheets.spreadsheets.values.update({
  spreadsheetId,
  range: "guides!A2:D5",
  valueInputOption: "USER_ENTERED",
  requestBody: {
    values: [
      ["guide-1", "Guide Andi", "+62-XXX", "true"],
      ["guide-2", "Guide Beni", "+62-XXX", "true"],
      ["guide-3", "Guide Citra", "+62-XXX", "true"],
    ],
  },
});

const orderHeader = [
  "id",
  "created_at",
  "status",
  "name",
  "phone",
  "email",
  "pickup",
  "transport",
  "package_slugs",
  "total",
  "notes",
  "payment_ref",
  "idempotency_key",
  "vehicle_id",
  "guide_id",
];
await setHeader("orders", orderHeader);

const settingsRows = [
  ["key", "value"],
  ["site_name", "The Grand Voyage"],
  ["studio_name", "Makutharama Puppet Studio"],
  ["currency", "USD"],
  ["contact_email", "hello@makutharama.com"],
  ["default_locale", "en"],
  ["shared_guests_per_day", "12"],
  ["vip_cars_per_day", "3"],
  ["usd_to_idr_rate", "16000"],
];
await sheets.spreadsheets.values.update({
  spreadsheetId,
  range: "settings!A1",
  valueInputOption: "USER_ENTERED",
  requestBody: { values: settingsRows },
});

console.log("Patched: orders headers, availability, vehicles, guides, settings");