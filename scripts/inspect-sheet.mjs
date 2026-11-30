import { google } from "googleapis";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  }
}

const id = process.env.GOOGLE_SHEETS_ID;
const keyRel = (process.env.GOOGLE_APPLICATION_CREDENTIALS ?? "./.secrets/google-service-account.json").replace(/^\.\//, "");
const keyFile = path.join(root, keyRel);

const auth = new google.auth.GoogleAuth({
  keyFile,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const sheets = google.sheets({ version: "v4", auth });

const range = process.argv[2] ?? "characters!A1:H30";
const res = await sheets.spreadsheets.values.get({ spreadsheetId: id, range });
console.log(JSON.stringify(res.data.values ?? [], null, 2));