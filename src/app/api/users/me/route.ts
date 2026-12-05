import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { cacheDel } from "@/lib/cache";
import { blockedOrigin, error, json } from "@/lib/http";
import { cleanText, safeHttpUrl } from "@/lib/security";
import { listOccasionsFor } from "@/lib/occasions";

const patchSchema = z.object({
  displayName: z.string().trim().min(2).max(60).optional(),
  bio: z.string().max(280).optional(),
  likes: z.string().max(280).optional(),
  dislikes: z.string().max(280).optional(),
  sizes: z.string().max(120).optional(),
  city: z.string().max(80).optional(),
});

export async function GET(request: Request) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to see your page.", 401);
  const occasions = await listOccasionsFor(viewer.id);
  const wishes = await prisma.wishlistItem.findMany({
    where: { ownerId: viewer.id, occasionId: null, status: { not: "REMOVED" } },
    orderBy: { createdAt: "desc" },
  });
  return json({
    user: viewer,
    occasions,
    wishes: wishes.map((wish) => ({ ...wish, url: safeHttpUrl(wish.url) ?? "" })),
  });
}

export async function PATCH(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Check the profile fields and try again.");
  const user = await prisma.user.update({
    where: { id: viewer.id },
    data: {
      displayName: parsed.data.displayName ? cleanText(parsed.data.displayName, 60) : undefined,
      bio: parsed.data.bio !== undefined ? cleanText(parsed.data.bio, 280) : undefined,
      likes: parsed.data.likes !== undefined ? cleanText(parsed.data.likes, 280) : undefined,
      dislikes: parsed.data.dislikes !== undefined ? cleanText(parsed.data.dislikes, 280) : undefined,
      sizes: parsed.data.sizes !== undefined ? cleanText(parsed.data.sizes, 120) : undefined,
      city: parsed.data.city !== undefined ? cleanText(parsed.data.city, 80) : undefined,
    },
  });
  await cacheDel(`profile:${user.handle}`);
  return json({
    user: {
      id: user.id,
      email: user.email,
      handle: user.handle,
      displayName: user.displayName,
      bio: user.bio,
      likes: user.likes,
      dislikes: user.dislikes,
      sizes: user.sizes,
      city: user.city,
    },
  });
}
