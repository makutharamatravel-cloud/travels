import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { requestIsHttps } from "@/lib/admin/request-https";

const COOKIE = "makutharama_admin";
const SESSION_SALT = "makutharama-admin-session-v1";

export function adminPassword(): string | undefined {
  const secret = process.env.ADMIN_PASSWORD?.trim();
  return secret || undefined;
}

/** Opaque session value stored in the cookie (not the raw password). */
export function adminSessionToken(): string {
  const secret = adminPassword();
  if (!secret) {
    throw new Error("ADMIN_PASSWORD is not set");
  }
  return createHmac("sha256", secret).update(SESSION_SALT).digest("base64url");
}

function tokensMatch(cookieValue: string, expected: string): boolean {
  const a = Buffer.from(cookieValue);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  if (!value) return false;
  try {
    return tokensMatch(value, adminSessionToken());
  } catch {
    return false;
  }
}

export const adminSessionCookieName = COOKIE;

export function adminSessionCookieOptions(request: Request): {
  httpOnly: boolean;
  sameSite: "lax";
  secure: boolean;
  path: string;
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: "lax",
    // Secure cookies are ignored on plain HTTP — that caused login loops on http://www...
    secure: requestIsHttps(request),
    path: "/",
    maxAge: 60 * 60 * 8,
  };
}

export function clearAdminSessionCookieOptions(): {
  httpOnly: boolean;
  path: string;
  maxAge: number;
} {
  return {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  };
}