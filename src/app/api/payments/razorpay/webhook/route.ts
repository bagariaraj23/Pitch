import { prisma } from "@/lib/prisma";
import { error, json } from "@/lib/http";
import { markPaid } from "@/lib/occasions";
import { verifyWebhook } from "@/lib/payments";

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  if (!verifyWebhook(raw, signature)) return error("Webhook signature did not match.", 400);

  const event = JSON.parse(raw) as {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string } } };
  };
  if (event.event !== "payment.captured") return json({ ok: true });

  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id) return json({ ok: true });
  const row = await prisma.contribution.findUnique({ where: { providerOrderId: payment.order_id } });
  if (!row) return json({ ok: true });
  await markPaid(row.id, payment.id);
  return json({ ok: true });
}
