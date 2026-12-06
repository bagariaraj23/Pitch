import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { cacheDel } from "@/lib/cache";
import { releaseItemImage } from "@/lib/item-image";
import { blockedOrigin, error, json } from "@/lib/http";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const { id } = await context.params;
  const wish = await prisma.wishlistItem.findUnique({ where: { id } });
  if (!wish || wish.ownerId !== viewer.id || wish.occasionId) return error("That wish is not on your page.", 404);
  await releaseItemImage(id);
  await prisma.wishlistItem.update({ where: { id }, data: { status: "REMOVED" } });
  await cacheDel(`profile:${viewer.handle}`);
  return json({ ok: true });
}
