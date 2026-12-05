import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { error, json } from "@/lib/http";
import { releaseItem } from "@/lib/occasions";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const { id } = await context.params;
  const item = await prisma.wishlistItem.findUnique({ where: { id }, include: { occasion: true } });
  if (!item) return error("That gift is not on the list.", 404);
  try {
    await releaseItem(id, viewer.id, item.occasion?.organizerId === viewer.id);
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not put that gift back.", 409);
  }
  return json({ ok: true });
}
