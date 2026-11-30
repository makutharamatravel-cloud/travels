import { cookies } from "next/headers";

const COOKIE = "makutharama_admin";

export function adminToken(): string {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) {
    throw new Error("ADMIN_PASSWORD is not set");
  }
  return secret;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  if (!value) return false;
  try {
    return value === adminToken();
  } catch {
    return false;
  }
}

export function adminCookieHeader(): { name: string; value: string; options: object } {
  const token = adminToken();
  return {
    name: COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    },
  };
}

export function clearAdminCookieHeader(): { name: string; value: string; options: object } {
  return {
    name: COOKIE,
    value: "",
    options: { httpOnly: true, path: "/", maxAge: 0 },
  };
}