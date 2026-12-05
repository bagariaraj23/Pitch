import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { error, json } from "@/lib/http";
import { rupeesToPaise } from "@/lib/money";
import { startContribution } from "@/lib/payments";

const bodySchema = z.object({
  code: z.string().min(2),
  amountRupees: z.number().positive().max(500000),
  note: z.string().max(180).optional().default(""),
  itemId: z.string().uuid().nullable().optional(),
});

export async function POST(request: Request) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to chip in.", 401);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Enter an amount to chip in.");

  const occasion = await prisma.occasion.findUnique({ where: { code: parsed.data.code } });
  if (!occasion) return error("That occasion link does not exist.", 404);
  if (occasion.status === "SETTLED") return error("This pot is already settled.");
  if (occasion.honoreeId === viewer.id) return error("The receiver does not chip into their own pot.");

  if (parsed.data.itemId) {
    const item = await prisma.wishlistItem.findFirst({
      where: { id: parsed.data.itemId, occasionId: occasion.id, kind: "GOAL" },
    });
    if (!item) return error("That group gift is not on this occasion.");
  }

  try {
    const payment = await startContribution({
      occasionId: occasion.id,
      userId: viewer.id,
      amountPaise: rupeesToPaise(parsed.data.amountRupees),
      note: parsed.data.note,
      itemId: parsed.data.itemId ?? null,
    });
    return json(payment, 201);
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not start the payment.", 502);
  }
}
