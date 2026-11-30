import { verifyMidtransNotification } from "@/lib/payment/midtrans";
import { updateOrderCells } from "@/lib/sheets/update-order";

export async function POST(request: Request) {
  const payload = (await request.json()) as Record<string, unknown>;
  const { orderId, status } = await verifyMidtransNotification(payload);

  if (!orderId) {
    return Response.json({ ok: false }, { status: 400 });
  }

  if (status === "paid") {
    await updateOrderCells(orderId, {
      status: "paid",
      payment_ref: String(payload.transaction_id ?? ""),
    });
  } else if (status === "failed") {
    await updateOrderCells(orderId, {
      status: "cancelled",
      payment_ref: String(payload.transaction_id ?? "failed"),
    });
  }

  return Response.json({ ok: true });
}