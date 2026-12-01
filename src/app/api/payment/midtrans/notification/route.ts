import { getOrderById } from "@/lib/booking/get-order";
import { paymentMailFromRecord, sendPaymentResultEmail } from "@/lib/mail/messages";
import { verifyMidtransNotification } from "@/lib/payment/midtrans";
import { updateOrderCells } from "@/lib/sheets/update-order";

export async function POST(request: Request) {
  const payload = (await request.json()) as Record<string, unknown>;
  const { orderId, status } = await verifyMidtransNotification(payload);

  if (!orderId) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const record = await getOrderById(orderId);

  if (status === "paid") {
    await updateOrderCells(orderId, {
      status: "paid",
      payment_ref: String(payload.transaction_id ?? ""),
    });
    if (record && record.order.status !== "paid" && record.order.status !== "confirmed") {
      await sendPaymentResultEmail(await paymentMailFromRecord(record, "id", true));
    }
  } else if (status === "failed") {
    await updateOrderCells(orderId, {
      status: "cancelled",
      payment_ref: String(payload.transaction_id ?? "failed"),
    });
    if (record && record.order.status !== "cancelled") {
      await sendPaymentResultEmail(await paymentMailFromRecord(record, "id", false));
    }
  }

  return Response.json({ ok: true });
}
