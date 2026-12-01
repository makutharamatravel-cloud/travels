const COOKIE = "mk_orders";
const MAX_AGE = 60 * 60 * 24 * 180;

export function orderIdsFromCookie(raw: string | undefined | null): string[] {
  if (!raw) return [];
  return decodeURIComponent(raw)
    .split(",")
    .map((id) => id.trim())
    .filter((id) => /^ORD-[A-Za-z0-9-]+$/.test(id));
}

export function rememberOrderCookie(response: Response, request: Request, orderId: string): Response {
  const header = request.headers.get("cookie") ?? "";
  const match = header.match(/(?:^|; )mk_orders=([^;]*)/);
  const ids = orderIdsFromCookie(match?.[1]);
  const next = [...new Set([...ids, orderId])].slice(-20);
  response.headers.append(
    "Set-Cookie",
    `${COOKIE}=${encodeURIComponent(next.join(","))}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax; HttpOnly`,
  );
  return response;
}
