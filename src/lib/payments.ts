import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { markPaid } from "@/lib/occasions";
import { ExternalServiceError, NotFoundError, ValidationError } from "@/lib/errors";
import { safeEqual } from "@/lib/security";

export function razorpayReady() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export async function startContribution(input: {
  occasionId: string;
  userId: string;
  amountPaise: number;
  note: string;
  itemId: string | null;
}) {
  if (!razorpayReady()) {
    throw new ExternalServiceError("Payments are not connected yet. A chip-in is not recorded until Razorpay confirms it.");
  }

  const contribution = await prisma.contribution.create({
    data: {
      occasionId: input.occasionId,
      contributorId: input.userId,
      amountPaise: input.amountPaise,
      note: input.note,
      itemId: input.itemId,
      provider: "razorpay",
      status: "pending",
    },
  });

  const keyId = process.env.RAZORPAY_KEY_ID as string;
  const keySecret = process.env.RAZORPAY_KEY_SECRET as string;
  const receipt = `uphaar_${contribution.id.replace(/-/g, "").slice(0, 20)}`;
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      amount: contribution.amountPaise,
      currency: "INR",
      receipt,
      notes: { contributionId: contribution.id },
    }),
  });
  if (!response.ok) {
    await prisma.contribution.update({
      where: { id: contribution.id },
      data: { status: "failed" },
    });
    throw new ExternalServiceError("Razorpay could not start this payment.");
  }
  const order = (await response.json()) as { id?: string; amount?: number };
  if (!order.id || order.amount !== contribution.amountPaise) {
    await prisma.contribution.update({
      where: { id: contribution.id },
      data: { status: "failed" },
    });
    throw new ExternalServiceError("Razorpay returned an order we will not accept.");
  }
  await prisma.contribution.update({
    where: { id: contribution.id },
    data: { providerOrderId: order.id },
  });
  return {
    mode: "razorpay" as const,
    contributionId: contribution.id,
    amountPaise: contribution.amountPaise,
    keyId,
    orderId: order.id,
  };
}

export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}

export async function confirmRazorpay(input: {
  orderId: string;
  paymentId: string;
  signature: string;
  userId: string;
}) {
  if (!verifyRazorpaySignature(input.orderId, input.paymentId, input.signature)) {
    throw new ValidationError("Payment signature did not match.");
  }
  const row = await prisma.contribution.findUnique({ where: { providerOrderId: input.orderId } });
  if (!row || row.contributorId !== input.userId) throw new NotFoundError("We could not match that payment.");
  if (row.provider !== "razorpay") throw new ValidationError("This payment has to finish in Razorpay.");
  return markPaid(row.id, input.paymentId);
}

export function verifyWebhook(rawBody: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}
