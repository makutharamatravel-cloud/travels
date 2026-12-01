import { guestOrdersByContact, guestOrdersByOrderId } from "@/lib/booking/guest-orders";
import { getLocale } from "@/i18n/get-locale";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    phone?: string;
    orderId?: string;
  } | null;
  const orderId = body?.orderId?.trim() ?? "";
  const email = body?.email?.trim() ?? "";
  const phone = body?.phone?.trim() ?? "";
  const locale = await getLocale();

  if (orderId) {
    const orders = await guestOrdersByOrderId(orderId, locale);
    return Response.json({ ok: true, orders });
  }

  if (!email.includes("@") || phone.replace(/\D/g, "").length < 8) {
    return Response.json(
      { ok: false, error: "Enter an order code, or the email and phone from the booking." },
      { status: 400 },
    );
  }

  const orders = await guestOrdersByContact(email, phone, locale);
  return Response.json({ ok: true, orders });
}