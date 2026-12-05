/**
 * Lists tabs/headers and flags issues vs docs/SPREADSHEET.md
 * Run: node scripts/audit-spreadsheet.mjs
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

const REQUIRED_TABS = {
  packages: ["slug", "title_en", "price_display", "active"],
  characters: ["slug", "nama", "symbol", "description_en", "active"],
  settings: ["key", "value"],
  orders: ["id", "created_at", "status", "transport", "package_slugs", "total", "notes"],
  order_lines: ["order_id", "package_slug", "tour_date", "qty"],
  availability: ["date", "package_slug", "transport", "capacity", "departure_times"],
  destinations: ["slug", "title_en", "active"],
  inquiries: ["created_at", "name", "email", "message"],
  guest_feedback: ["id", "created_at", "tour_slug", "rating"],
  vehicles: ["id", "name", "active"],
  guides: ["id", "name", "active"],
  package_price_tiers: ["package_slug", "guest_type", "tier", "price_idr"],
};

const IGNORE_TABS = new Set(["readme", "sheet1"]);

const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
const keyRel = (process.env.GOOGLE_APPLICATION_CREDENTIALS ?? "./.secrets/google-service-account.json").replace(
  /^\.\//,
  "",
);
const keyFile = path.join(root, keyRel);

const auth = new google.auth.GoogleAuth({
  keyFile,
  scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
});
const sheets = google.sheets({ version: "v4", auth });

function norm(h) {
  return String(h ?? "")
    .trim()
    .toLowerCase();
}

function looksLikeTimes(value) {
  return /\d{1,2}:\d{2}/.test(String(value ?? ""));
}

const meta = await sheets.spreadsheets.get({
  spreadsheetId,
  fields: "properties.title,sheets.properties.title",
});
const title = meta.data.properties?.title ?? "?";
const tabs = meta.data.sheets?.map((s) => s.properties?.title).filter(Boolean) ?? [];

console.log(`Spreadsheet: ${title}`);
console.log(`ID: ${spreadsheetId}\n`);

const tabSet = new Set(tabs.map((t) => t.toLowerCase()));
let issues = 0;

for (const [tab, required] of Object.entries(REQUIRED_TABS)) {
  if (!tabSet.has(tab)) {
    console.log(`✗ Missing tab: ${tab}`);
    issues++;
  }
}

for (const tab of tabs) {
  if (IGNORE_TABS.has(norm(tab))) continue;
  const lower = norm(tab);
  if (!REQUIRED_TABS[lower] && lower !== "pandawa brothers") {
    console.log(`? Extra tab (website may ignore): ${tab}`);
  }
  if (lower === "pandawa brothers") {
    console.log(`✗ Tab "${tab}" is not used by the website — duplicate/legacy. Safe to delete or hide.`);
    issues++;
  }
}

console.log("");

for (const tab of tabs) {
  const required = REQUIRED_TABS[norm(tab)];
  if (!required) continue;
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${tab}!A1:ZZ5` });
  const header = (res.data.values?.[0] ?? []).map(norm);
  const missing = required.filter((col) => !header.includes(col));
  if (missing.length) {
    console.log(`✗ Tab "${tab}" missing columns: ${missing.join(", ")}`);
    issues++;
  } else {
    console.log(`✓ Tab "${tab}" core headers OK`);
  }
  if (norm(tab) === "availability" && res.data.values?.length > 1) {
    const bookedIdx = header.indexOf("booked");
    const timesIdx = header.indexOf("departure_times");
    for (let i = 1; i < res.data.values.length; i++) {
      const row = res.data.values[i];
      const booked = bookedIdx >= 0 ? row[bookedIdx] : "";
      if (looksLikeTimes(booked) && timesIdx < 0) {
        console.log(`  ✗ Row ${i + 1}: pickup times in "booked" column — run node scripts/fix-spreadsheet.mjs`);
        issues++;
      }
    }
  }
}

console.log(`\n${issues === 0 ? "No critical issues found." : `${issues} issue(s) — run: node scripts/fix-spreadsheet.mjs`}`);