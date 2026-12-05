import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { error, json } from "@/lib/http";
import { claimItem } from "@/lib/occasions";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to select a gift.", 401);
  const { id } = await context.params;
  const item = await prisma.wishlistItem.findUnique({
    where: { id },
    include: { occasion: true },
  });
  if (!item) return error("That gift is not on the list.", 404);
  if (item.occasion && item.occasion.honoreeId === viewer.id) {
    return error("You are the receiver. Others will select from your list.", 403);
  }
  if (item.occasion?.status === "SETTLED") return error("This occasion is already wrapped up.");
  try {
    await claimItem(id, viewer.id);
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not select that gift.", 409);
  }
  return json({ ok: true });
}
