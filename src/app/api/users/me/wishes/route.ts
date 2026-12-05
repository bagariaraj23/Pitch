import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { bandForAmount, rupeesToPaise } from "@/lib/money";
import { cleanText, requireSafeHttpUrl } from "@/lib/security";

const bodySchema = z.object({
  title: z.string().trim().min(2).max(80),
  url: z.string().max(400).optional().default(""),
  note: z.string().max(240).optional().default(""),
  amountRupees: z.number().int().min(1).max(500000),
});

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Add a name and a price for the wish.");
  let amountPaise: number;
  let url = "";
  try {
    amountPaise = rupeesToPaise(parsed.data.amountRupees);
    url = requireSafeHttpUrl(parsed.data.url);
  } catch (err) {
    return fromError(err);
  }
  const wish = await prisma.wishlistItem.create({
    data: {
      ownerId: viewer.id,
      title: cleanText(parsed.data.title, 80),
      url,
      note: cleanText(parsed.data.note, 240),
      amountPaise,
      kind: "EXCLUSIVE",
      priceBand: bandForAmount(amountPaise, "EXCLUSIVE"),
    },
  });
  return json({ wish }, 201);
}
