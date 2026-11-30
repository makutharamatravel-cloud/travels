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

const CHARACTER_HEADERS = [
  "slug",
  "nama",
  "symbol",
  "description_en",
  "image_url",
  "sort_order",
  "active",
];

async function clearAndWrite(tab, values) {
  await sheets.spreadsheets.values.clear({
    spreadsheetId,
    range: `${tab}!A:Z`,
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${tab}!A1`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values },
  });
}

async function ensureTab(title) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const exists = meta.data.sheets?.some((s) => s.properties?.title === title);
  if (exists) return;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [{ addSheet: { properties: { title } } }],
    },
  });
}

const charJson = path.join(path.dirname(fileURLToPath(import.meta.url)), "characters-export.json");
if (!fs.existsSync(charJson)) {
  console.error("Run: python scripts/export-characters.py first");
  process.exit(1);
}
const characters = JSON.parse(fs.readFileSync(charJson, "utf8"));

const characterRows = [
  CHARACTER_HEADERS,
  ...characters.map((c) => [
    c.slug,
    c.nama,
    c.symbol,
    c.description_en,
    c.image_url,
    String(c.sort_order),
    c.active,
  ]),
];

await clearAndWrite("characters", characterRows);

await ensureTab("settings");
await clearAndWrite("settings", [
  ["key", "value"],
  ["site_name", "The Grand Voyage"],
  ["studio_name", "Makutharama Puppet Studio"],
  ["currency", "USD"],
  ["contact_email", "hello@makutharama.com"],
  ["default_locale", "en"],
]);

await ensureTab("orders");
await clearAndWrite("orders", [
  [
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
  ],
]);

await ensureTab("order_lines");
await clearAndWrite("order_lines", [
  ["order_id", "package_slug", "tour_date", "qty", "subtotal"],
]);

const packageDescriptions = {
  "jakarta-half-day":
    "A half-day private or shared route through Jakarta highlights, ending at Makutharama Puppet Studio with stories behind each character.",
  "jakarta-full-day":
    "A full-day private or shared Jakarta journey: museums, Old City atmosphere, lunch, and an unhurried studio visit with wayang storytelling.",
};

const pkgRes = await sheets.spreadsheets.values.get({
  spreadsheetId,
  range: "packages!A1:Z10",
});
const pkgValues = pkgRes.data.values ?? [];
if (pkgValues.length > 0) {
  const header = pkgValues[0].map((h) => String(h).trim());
  const slugIdx = header.findIndex((h) => h.toLowerCase() === "slug");
  let descIdx = header.findIndex((h) => h.toLowerCase() === "description_en");
  if (descIdx === -1) {
    header.push("description_en");
    descIdx = header.length - 1;
    pkgValues[0] = header;
    for (let i = 1; i < pkgValues.length; i++) {
      while (pkgValues[i].length < header.length) pkgValues[i].push("");
      const slug = slugIdx >= 0 ? pkgValues[i][slugIdx] : "";
      pkgValues[i][descIdx] = packageDescriptions[slug] ?? "";
    }
    await clearAndWrite("packages", pkgValues);
  }
}

console.log("Sync complete:");
console.log("- characters:", characterRows.length - 1, "rows");
console.log("- settings, orders, order_lines headers ready");
console.log("- packages description_en added if missing");