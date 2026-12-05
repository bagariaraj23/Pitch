import { createHmac, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { markPaid } from "@/lib/occasions";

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
  const provider = razorpayReady() ? "razorpay" : "mock";
  const contribution = await prisma.contribution.create({
    data: {
      occasionId: input.occasionId,
      contributorId: input.userId,
      amountPaise: input.amountPaise,
      note: input.note.trim(),
      itemId: input.itemId,
      provider,
      status: "pending",
    },
  });

  if (provider === "mock") {
    return {
      mode: "mock" as const,
      contributionId: contribution.id,
      amountPaise: contribution.amountPaise,
    };
  }

  const keyId = process.env.RAZORPAY_KEY_ID as string;
  const keySecret = process.env.RAZORPAY_KEY_SECRET as string;
  const receipt = `pitch_${contribution.id.replace(/-/g, "").slice(0, 20)}`;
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
    throw new Error("Razorpay could not start this payment.");
  }
  const order = (await response.json()) as { id: string };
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

export async function confirmMock(contributionId: string, userId: string) {
  const row = await prisma.contribution.findUnique({ where: { id: contributionId } });
  if (!row || row.contributorId !== userId) throw new Error("Contribution not found.");
  if (row.provider !== "mock") throw new Error("This payment has to finish in Razorpay.");
  if (row.status === "paid") return row;
  return markPaid(contributionId, `mock_${randomUUID()}`);
}

export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  return expected === signature;
}

export async function confirmRazorpay(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}) {
  if (!verifyRazorpaySignature(input.orderId, input.paymentId, input.signature)) {
    throw new Error("Payment signature did not match.");
  }
  const row = await prisma.contribution.findUnique({ where: { providerOrderId: input.orderId } });
  if (!row) throw new Error("We could not match that payment.");
  return markPaid(row.id, input.paymentId);
}

export function verifyWebhook(rawBody: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return expected === signature;
}
