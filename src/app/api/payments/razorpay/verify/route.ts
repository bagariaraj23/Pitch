import { z } from "zod";
import { error, json } from "@/lib/http";
import { confirmRazorpay } from "@/lib/payments";

const bodySchema = z.object({
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Payment confirmation was incomplete.");
  try {
    await confirmRazorpay({
      orderId: parsed.data.razorpay_order_id,
      paymentId: parsed.data.razorpay_payment_id,
      signature: parsed.data.razorpay_signature,
    });
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not confirm the payment.", 400);
  }
  return json({ ok: true });
}
