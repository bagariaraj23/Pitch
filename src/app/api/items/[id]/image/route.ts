import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { sniffImage, stripImageMetadata } from "@/lib/avatar";
import { storeItemImage } from "@/lib/item-image";
import { blockedOrigin, error, json } from "@/lib/http";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const image = await prisma.itemImage.findUnique({ where: { itemId: id } });
  if (!image?.bytes || !image.type) return new Response(null, { status: 404 });
  return new Response(Buffer.from(image.bytes), {
    headers: {
      "content-type": image.type,
      "cache-control": "public, max-age=300",
      "x-content-type-options": "nosniff",
    },
  });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  if (!(await rateLimit(`item-image:${viewer.id}:${clientAddress(request)}`, 20, 60 * 60 * 1000))) {
    return error("Too many pictures. Wait a little.", 429);
  }

  const { id } = await context.params;
  const item = await prisma.wishlistItem.findUnique({
    where: { id },
    select: { ownerId: true, status: true, occasion: { select: { organizerId: true, honoreeId: true, status: true } } },
  });
  if (!item || item.status === "REMOVED") return error("That product is no longer listed.", 404);
  if (item.occasion?.status === "SETTLED") return error("This list is already closed.");
  const allowed = item.ownerId === viewer.id || item.occasion?.organizerId === viewer.id || item.occasion?.honoreeId === viewer.id;
  if (!allowed) return error("You can't add a photo to this product.", 403);

  const form = await request.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File)) return error("Choose a picture.");
  if (file.size > 1_200_000) return error("Use a picture under 1.2 MB.");
  const cleaned = stripImageMetadata(new Uint8Array(await file.arrayBuffer()));
  const type = cleaned ? sniffImage(cleaned) : null;
  if (!cleaned || !type) return error("Use a JPEG, PNG, or WebP picture.");

  await storeItemImage(id, cleaned, type);
  return json({ imageUrl: `/api/items/${id}/image` });
}
