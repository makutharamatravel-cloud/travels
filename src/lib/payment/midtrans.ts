import { getNumberSetting } from "@/lib/sheets/settings";
import type { CreatedOrder } from "@/lib/booking/create-order";

type Customer = { name: string; email: string; phone: string };

function isMidtransConfigured(): boolean {
  return Boolean(process.env.MIDTRANS_SERVER_KEY?.trim());
}

export function paymentMode(): "midtrans" | "demo" {
  return isMidtransConfigured() ? "midtrans" : "demo";
}

export async function createSnapToken(
  order: CreatedOrder,
  customer: Customer,
): Promise<string | null> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return null;

  const rate = await getNumberSetting("usd_to_idr_rate", 16000);
  const grossAmount = Math.round(order.total * rate);
  if (grossAmount < 10000) {
    throw new Error("Payment amount too low for gateway.");
  }

  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const base = isProduction ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";

  const itemDetails = order.lines.map((line, index) => ({
    id: `${line.packageSlug}-${index}`,
    price: Math.round((line.subtotal / line.qty) * rate),
    quantity: line.qty,
    name: `${line.title} (${line.tourDate})`.slice(0, 50),
  }));

  const body = {
    transaction_details: {
      order_id: order.orderId,
      gross_amount: grossAmount,
    },
    customer_details: {
      first_name: customer.name.split(" ")[0] ?? customer.name,
      email: customer.email,
      phone: customer.phone,
    },
    item_details: itemDetails,
    enabled_payments: ["credit_card"],
    credit_card: {
      secure: true,
    },
  };

  const auth = Buffer.from(`${serverKey}:`).toString("base64");
  const res = await fetch(`${base}/snap/v1/transactions`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as { token?: string; error_messages?: string[] };
  if (!res.ok || !data.token) {
    throw new Error(data.error_messages?.join(", ") ?? "Could not start payment.");
  }
  return data.token;
}

export async function verifyMidtransNotification(payload: Record<string, unknown>): Promise<{
  orderId: string;
  status: "paid" | "pending" | "failed";
}> {
  const orderId = String(payload.order_id ?? "");
  const transactionStatus = String(payload.transaction_status ?? "");
  const fraud = String(payload.fraud_status ?? "accept");

  let status: "paid" | "pending" | "failed" = "pending";
  if (transactionStatus === "capture" && fraud === "accept") status = "paid";
  if (transactionStatus === "settlement") status = "paid";
  if (["deny", "cancel", "expire"].includes(transactionStatus)) status = "failed";

  return { orderId, status };
}