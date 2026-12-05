import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { error, json } from "@/lib/http";
import { bandForAmount, rupeesToPaise } from "@/lib/money";

const bodySchema = z.object({
  title: z.string().trim().min(2).max(80),
  url: z.string().max(400).optional().default(""),
  note: z.string().max(240).optional().default(""),
  amountRupees: z.number().positive().max(500000),
});

export async function POST(request: Request) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Add a name and a price for the wish.");
  const amountPaise = rupeesToPaise(parsed.data.amountRupees);
  const wish = await prisma.wishlistItem.create({
    data: {
      ownerId: viewer.id,
      title: parsed.data.title,
      url: parsed.data.url,
      note: parsed.data.note,
      amountPaise,
      kind: "EXCLUSIVE",
      priceBand: bandForAmount(amountPaise, "EXCLUSIVE"),
    },
  });
  return json({ wish }, 201);
}
