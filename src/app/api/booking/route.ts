import {
  createBookingOrder,
  createCarRentalOrder,
  type BookingInput,
  type CarRentalInput,
} from "@/lib/booking/create-order";
import { isCarRentalPublic } from "@/lib/car-rental/public-feature";
import { getLocale } from "@/i18n/get-locale";
import { rememberOrderCookie } from "@/lib/booking/order-cookie";
import { sendOrderReceivedEmail } from "@/lib/mail/messages";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as BookingInput &
      Partial<CarRentalInput> & { product?: string };
    const idempotencyKey =
      body.idempotencyKey ??
      request.headers.get("Idempotency-Key") ??
      undefined;

    const locale = await getLocale();
    const origin = requestOrigin(request);

    if (body.product === "car_rental") {
      if (!(await isCarRentalPublic())) {
        return Response.json(
          { ok: false, error: "Car rental is not available yet. Please contact us." },
          { status: 503 },
        );
      }
      const order = await createCarRentalOrder({
        vehicleSlug: body.vehicleSlug ?? "",
        city: body.city ?? "jakarta",
        startDate: body.startDate ?? "",
        endDate: body.endDate ?? "",
        name: body.name,
        phone: body.phone,
        email: body.email,
        pickup: body.pickup,
        notes: body.notes,
        idempotencyKey,
      });
      await sendOrderReceivedEmail({
        locale,
        to: body.email,
        name: body.name,
        orderId: order.orderId,
        totalUsd: order.total,
        lines: order.lines,
        pickup: body.pickup,
        notes: body.notes,
        payUrl: `${origin}/book/pay/${encodeURIComponent(order.orderId)}`,
      });
      return rememberOrderCookie(Response.json({ ok: true, order }), request, order.orderId);
    }

    const order = await createBookingOrder({ ...body, idempotencyKey });
    await sendOrderReceivedEmail({
      locale,
      to: body.email,
      name: body.name,
      orderId: order.orderId,
      totalUsd: order.total,
      lines: order.lines,
      pickup: body.pickup,
      notes: body.notes,
      transport: body.transport,
      startTime: body.startTime,
      payUrl: `${origin}/book/pay/${encodeURIComponent(order.orderId)}`,
    });
    return rememberOrderCookie(Response.json({ ok: true, order }), request, order.orderId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Booking failed.";
    const status = message.includes("capacity") ? 409 : 400;
    return Response.json({ ok: false, error: message }, { status });
  }
}

function requestOrigin(request: Request): string {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? (host?.includes("localhost") ? "http" : "https");
  if (host) return `${proto}://${host}`;
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}