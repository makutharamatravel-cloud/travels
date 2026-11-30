import { adminCookieHeader } from "@/lib/admin/session";

export async function POST(request: Request) {
  const body = (await request.json()) as { password?: string };
  const expected = process.env.ADMIN_PASSWORD;

  if (!expected) {
    return Response.json({ ok: false, error: "Admin not configured." }, { status: 503 });
  }

  if (body.password !== expected) {
    return Response.json({ ok: false, error: "Invalid password." }, { status: 401 });
  }

  const cookie = adminCookieHeader();
  const res = Response.json({ ok: true });
  res.headers.append(
    "Set-Cookie",
    `${cookie.name}=${cookie.value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${
      process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`,
  );
  return res;
}