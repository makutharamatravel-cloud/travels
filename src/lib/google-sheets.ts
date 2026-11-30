import "server-only";

import { google } from "googleapis";
import path from "path";

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

function credentialsPath(): string {
  const fromEnv = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!fromEnv) {
    throw new Error("GOOGLE_APPLICATION_CREDENTIALS is not set");
  }
  return path.isAbsolute(fromEnv) ? fromEnv : path.join(process.cwd(), fromEnv);
}

function googleAuth() {
  const inline = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (inline) {
    return new google.auth.GoogleAuth({
      credentials: JSON.parse(inline) as Record<string, string>,
      scopes: SCOPES,
    });
  }
  return new google.auth.GoogleAuth({
    keyFile: credentialsPath(),
    scopes: SCOPES,
  });
}

function spreadsheetId(): string {
  const id = process.env.GOOGLE_SHEETS_ID;
  if (!id) {
    throw new Error("GOOGLE_SHEETS_ID is not set");
  }
  return id;
}

let sheetsClient: ReturnType<typeof google.sheets> | null = null;

export async function getGoogleSheetsClient() {
  if (sheetsClient) return sheetsClient;

  const auth = googleAuth();

  sheetsClient = google.sheets({ version: "v4", auth });
  return sheetsClient;
}

export function getSpreadsheetId() {
  return spreadsheetId();
}