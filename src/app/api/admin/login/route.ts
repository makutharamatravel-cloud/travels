import { cookies } from "next/headers";
import {
  adminPassword,
  adminSessionCookieName,
  adminSessionCookieOptions,
  adminSessionToken,
} from "@/lib/admin/session";

export async function POST(request: Request) {
  const body = (await request.json()) as { password?: string };
  const expected = adminPassword();

  if (!expected) {
    return Response.json({ ok: false, error: "Admin not configured." }, { status: 503 });
  }

  const attempt = String(body.password ?? "").trim();
  if (!attempt || attempt !== expected) {
    return Response.json({ ok: false, error: "Invalid password." }, { status: 401 });
  }

  const jar = await cookies();
  jar.set(adminSessionCookieName, adminSessionToken(), adminSessionCookieOptions(request));

  return Response.json({ ok: true });
}