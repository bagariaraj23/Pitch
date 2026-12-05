import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { cacheDel } from "@/lib/cache";
import { releaseItem } from "@/lib/occasions";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const { id } = await context.params;
  const item = await prisma.wishlistItem.findUnique({
    where: { id },
    include: { occasion: true, owner: { select: { handle: true } } },
  });
  if (!item) return error("That gift is not on the list.", 404);
  try {
    await releaseItem(id, viewer.id, item.occasion?.organizerId === viewer.id);
  } catch (err) {
    return fromError(err);
  }
  if (item.owner?.handle) await cacheDel(`profile:${item.owner.handle}`);
  return json({ ok: true });
}
