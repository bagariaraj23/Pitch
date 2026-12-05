import { prisma } from "@/lib/prisma";
import { error, json } from "@/lib/http";
import { markPaid } from "@/lib/occasions";
import { verifyWebhook } from "@/lib/payments";

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  if (!verifyWebhook(raw, signature)) return error("Webhook signature did not match.", 400);

  let event: {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; status?: string } } };
  };
  try {
    event = JSON.parse(raw) as typeof event;
  } catch {
    return error("Webhook body was not JSON.", 400);
  }
  if (event.event !== "payment.captured") return json({ ok: true });

  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id || !payment.id) return json({ ok: true });
  const row = await prisma.contribution.findUnique({ where: { providerOrderId: payment.order_id } });
  if (!row || row.status === "paid") return json({ ok: true });
  if (typeof payment.amount === "number" && payment.amount !== row.amountPaise) {
    return json({ ok: true, ignored: true });
  }
  try {
    await markPaid(row.id, payment.id);
  } catch {
    const again = await prisma.contribution.findUnique({ where: { id: row.id } });
    if (again?.status === "paid") return json({ ok: true });
    return error("Could not record that payment.", 500);
  }
  return json({ ok: true });
}
