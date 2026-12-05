/**
 * Repairs common schema issues (availability departure_times, README tab).
 * Run: node scripts/fix-spreadsheet.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { google } from "googleapis";
import { remapPackagesSheet } from "./lib/packages-columns.mjs";
import { tierRowsForSlug, tierRowsFromSeed, TIER_SEED_BY_SLUG } from "./lib/package-price-tier-seed.mjs";
import { OPTIONAL_PACKAGE_ROWS, packageRowToSheet } from "./lib/optional-packages.mjs";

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

const AVAILABILITY_HEADERS = ["date", "package_slug", "transport", "capacity", "departure_times", "booked"];

function norm(h) {
  return String(h ?? "")
    .trim()
    .toLowerCase();
}

function looksLikeTimes(value) {
  return /\d{1,2}:\d{2}/.test(String(value ?? ""));
}

async function ensureTab(title) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const exists = meta.data.sheets?.some((s) => s.properties?.title === title);
  if (exists) return;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ addSheet: { properties: { title } } }] },
  });
}

async function fixAvailability() {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: "availability!A1:Z500",
  });
  let rows = res.data.values ?? [];
  if (rows.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: "availability!A1",
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [AVAILABILITY_HEADERS] },
    });
    console.log("Created availability headers");
    return;
  }

  let header = rows[0].map((h) => String(h).trim());
  const headerNorm = header.map(norm);

  if (!headerNorm.includes("departure_times")) {
    const capIdx = headerNorm.indexOf("capacity");
    const bookedIdx = headerNorm.indexOf("booked");
    const insertAt = bookedIdx >= 0 ? bookedIdx : capIdx >= 0 ? capIdx + 1 : header.length;
    header = [...header.slice(0, insertAt), "departure_times", ...header.slice(insertAt)];
    for (let i = 1; i < rows.length; i++) {
      const row = [...rows[i]];
      while (row.length < header.length - 1) row.push("");
      const oldBookedIdx = bookedIdx >= 0 ? bookedIdx : -1;
      const timesValue =
        oldBookedIdx >= 0 && looksLikeTimes(rows[i][oldBookedIdx]) ? String(rows[i][oldBookedIdx]) : "";
      row.splice(insertAt, 0, timesValue);
      if (oldBookedIdx >= 0 && looksLikeTimes(rows[i][oldBookedIdx])) {
        row[oldBookedIdx + (insertAt <= oldBookedIdx ? 1 : 0)] = "";
      }
      rows[i] = row;
    }
    rows[0] = header;
  } else {
    const timesIdx = headerNorm.indexOf("departure_times");
    const bookedIdx = headerNorm.indexOf("booked");
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row) continue;
      const booked = bookedIdx >= 0 ? row[bookedIdx] : "";
      const times = timesIdx >= 0 ? row[timesIdx] : "";
      if (looksLikeTimes(booked) && !times) {
        while (row.length <= Math.max(timesIdx, bookedIdx)) row.push("");
        row[timesIdx] = booked;
        row[bookedIdx] = "";
        rows[i] = row;
      }
    }
  }

  const width = Math.max(header.length, ...rows.map((r) => r.length));
  const normalized = rows.map((row) => {
    const out = [...row];
    while (out.length < width) out.push("");
    return out.map((cell) => {
      const text = String(cell);
      return /^\d{4}-\d{2}-\d{2}$/.test(text) ? `'${text}` : text;
    });
  });

  await sheets.spreadsheets.values.clear({ spreadsheetId, range: "availability!A:Z" });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `availability!A1:${columnLetter(width)}${normalized.length}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: normalized },
  });
  console.log("Fixed availability tab (departure_times column + moved misplaced times)");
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

async function ensureOptionalPackages() {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: "packages!A1:ZZ500",
  });
  const rows = res.data.values ?? [];
  if (rows.length < 1) return;

  const header = rows[0].map((h) => String(h).trim());
  const slugIdx = header.map((h) => h.toLowerCase()).indexOf("slug");
  if (slugIdx < 0) return;

  let added = 0;
  for (const pkg of OPTIONAL_PACKAGE_ROWS) {
    const exists = rows.slice(1).some((r) => String(r[slugIdx] ?? "").trim() === pkg.slug);
    if (exists) continue;
    rows.push(packageRowToSheet(header, pkg));
    added++;
    console.log(`Added packages row: ${pkg.slug}`);
  }
  if (added === 0) return;

  const width = Math.max(...rows.map((r) => r.length));
  const padded = rows.map((row) => {
    const out = [...row];
    while (out.length < width) out.push("");
    return out;
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `packages!A1:${columnLetter(width)}${padded.length}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: padded },
  });
}

async function syncMissingTierSlugs() {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const exists = meta.data.sheets?.some((s) => s.properties?.title === "package_price_tiers");
  if (!exists) return;

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: "package_price_tiers!A2:D500",
  });
  const rows = res.data.values ?? [];
  const slugsPresent = new Set(rows.map((r) => String(r[0] ?? "").trim()).filter(Boolean));

  const toAppend = [];
  for (const slug of Object.keys(TIER_SEED_BY_SLUG)) {
    if (slugsPresent.has(slug)) continue;
    toAppend.push(...tierRowsForSlug(slug));
    console.log(`Adding IDR tiers for: ${slug}`);
  }
  if (toAppend.length === 0) return;

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: "package_price_tiers!A:D",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: toAppend },
  });
}

async function ensurePackagePriceTiers() {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const exists = meta.data.sheets?.some((s) => s.properties?.title === "package_price_tiers");
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: [{ addSheet: { properties: { title: "package_price_tiers" } } }] },
    });
  }

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: "package_price_tiers!A1:D500",
  });
  const rows = res.data.values ?? [];
  if (rows.length > 1 && rows.some((r, i) => i > 0 && r.some((c) => String(c).trim()))) {
    console.log("package_price_tiers already has data — skipped seed");
    return;
  }

  const seed = tierRowsFromSeed();
  await sheets.spreadsheets.values.clear({ spreadsheetId, range: "package_price_tiers!A:Z" });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: "package_price_tiers!A1",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: seed },
  });
  console.log("Seeded package_price_tiers (IDR group rates)");
}

async function fixPackages() {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: "packages!A1:ZZ500",
  });
  const rows = res.data.values ?? [];
  if (rows.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: "packages!A1",
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [remapPackagesSheet([])[0]] },
    });
    console.log("Created packages headers (canonical order)");
    return;
  }

  const normalized = remapPackagesSheet(rows);
  const width = Math.max(...normalized.map((r) => r.length));
  const padded = normalized.map((row) => {
    const out = [...row];
    while (out.length < width) out.push("");
    return out;
  });

  await sheets.spreadsheets.values.clear({ spreadsheetId, range: "packages!A:ZZ" });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `packages!A1:${columnLetter(width)}${padded.length}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: padded },
  });
  console.log("Redesigned packages tab: canonical column order + day_type/badge columns");
}

async function ensureReadme() {
  await ensureTab("README");
  const note = [
    ["Makutharama website database — do not rename tab headers in row 1"],
    ["Website reads tabs: packages, characters, settings, orders, order_lines, availability, destinations, inquiries, guest_feedback, vehicles, guides"],
    ["Tab Pandawa Brothers is NOT connected — delete or ignore"],
    ["Capacity: open days only exist on availability tab (Admin → Capacity)"],
    ["Docs: docs/SPREADSHEET.md in repo"],
  ];
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: "README!A1",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: note },
  });
  console.log("Updated README tab");
}

await ensureOptionalPackages();
await fixPackages();
await ensurePackagePriceTiers();
await syncMissingTierSlugs();
await fixAvailability();
await ensureReadme();
console.log("\nDone. Run: node scripts/audit-spreadsheet.mjs");