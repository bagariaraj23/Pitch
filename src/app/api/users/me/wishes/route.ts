import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { cacheDel } from "@/lib/cache";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { bandForAmount, rupeesToPaise } from "@/lib/money";
import { cleanText, requireSafeHttpUrl } from "@/lib/security";

const bodySchema = z.object({
  title: z.string().trim().min(2).max(80),
  url: z.string().max(400).optional().default(""),
  imageUrl: z.string().max(400).optional().default(""),
  merchant: z.string().max(80).optional().default(""),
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
  let imageUrl = "";
  try {
    amountPaise = rupeesToPaise(parsed.data.amountRupees);
    url = requireSafeHttpUrl(parsed.data.url);
    imageUrl = requireSafeHttpUrl(parsed.data.imageUrl);
  } catch (err) {
    return fromError(err);
  }
  const wish = await prisma.wishlistItem.create({
    data: {
      ownerId: viewer.id,
      title: cleanText(parsed.data.title, 80),
      url,
      imageUrl,
      merchant: cleanText(parsed.data.merchant, 80),
      note: cleanText(parsed.data.note, 240),
      amountPaise,
      kind: "EXCLUSIVE",
      priceBand: bandForAmount(amountPaise, "EXCLUSIVE"),
    },
  });
  await cacheDel(`profile:${viewer.handle}`);
  return json({
    wish: {
      id: wish.id,
      title: wish.title,
      url: wish.url,
      imageUrl: wish.imageUrl,
      merchant: wish.merchant,
      note: wish.note,
      amountPaise: wish.amountPaise,
      status: wish.status,
    },
  }, 201);
}
