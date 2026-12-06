import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { cleanText, parseChipRupees } from "@/lib/security";
import { startContribution } from "@/lib/payments";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  code: z.string().min(2).max(80),
  amountRupees: z.number().int(),
  note: z.string().max(180).optional().default(""),
  itemId: z.string().uuid().nullable().optional(),
});

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to chip in.", 401);
  if (!(await rateLimit(`chip:${viewer.id}:${clientAddress(request)}`, 20, 60 * 60 * 1000))) {
    return error("Too many chip-ins. Try again later.", 429);
  }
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
      amountPaise: parseChipRupees(parsed.data.amountRupees),
      note: cleanText(parsed.data.note, 180),
      itemId: parsed.data.itemId ?? null,
    });
    return json(payment, 201);
  } catch (err) {
    return fromError(err);
  }
}
