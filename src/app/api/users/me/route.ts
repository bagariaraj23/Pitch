import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { cacheDel } from "@/lib/cache";
import { error, json } from "@/lib/http";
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
  return json({ user: viewer, occasions, wishes });
}

export async function PATCH(request: Request) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Check the profile fields and try again.");
  const user = await prisma.user.update({
    where: { id: viewer.id },
    data: parsed.data,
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
