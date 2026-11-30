import { updateOrderCells } from "@/lib/sheets/update-order";
import { getOrderById } from "@/lib/booking/get-order";

export async function POST(request: Request) {
  if (process.env.MIDTRANS_SERVER_KEY) {
    return Response.json(
      { ok: false, error: "Demo payment disabled when Midtrans is configured." },
      { status: 400 },
    );
  }

  const body = (await request.json()) as { orderId?: string };
  if (!body.orderId) {
    return Response.json({ ok: false, error: "orderId required" }, { status: 400 });
  }

  const record = await getOrderById(body.orderId);
  if (!record) {
    return Response.json({ ok: false, error: "Order not found" }, { status: 404 });
  }

  await updateOrderCells(body.orderId, {
    status: "paid",
    payment_ref: `demo-${Date.now()}`,
  });

  return Response.json({ ok: true, status: "paid" });
}