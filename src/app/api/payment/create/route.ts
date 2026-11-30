import { getOrderById } from "@/lib/booking/get-order";
import { createSnapToken, paymentMode } from "@/lib/payment/midtrans";

export async function POST(request: Request) {
  const body = (await request.json()) as { orderId?: string };
  if (!body.orderId) {
    return Response.json({ ok: false, error: "orderId required" }, { status: 400 });
  }

  const record = await getOrderById(body.orderId);
  if (!record) {
    return Response.json({ ok: false, error: "Order not found" }, { status: 404 });
  }

  if (record.order.status === "paid" || record.order.status === "confirmed") {
    return Response.json({ ok: true, alreadyPaid: true, mode: paymentMode() });
  }

  const mode = paymentMode();
  if (mode === "demo") {
    return Response.json({ ok: true, mode: "demo" });
  }

  const total = Number.parseFloat(record.order.total) || 0;
  const order = {
    orderId: record.order.orderId,
    total,
    currency: "USD",
    lines: record.lines.map((l) => ({
      packageSlug: l.packageSlug,
      title: l.packageSlug,
      tourDate: l.tourDate,
      qty: Number.parseInt(l.qty, 10) || 1,
      subtotal: Number.parseFloat(l.subtotal) || 0,
    })),
  };

  const snapToken = await createSnapToken(order, {
    name: record.order.name,
    email: record.order.email,
    phone: record.order.phone,
  });

  return Response.json({ ok: true, mode: "midtrans", snapToken, clientKey: process.env.MIDTRANS_CLIENT_KEY });
}