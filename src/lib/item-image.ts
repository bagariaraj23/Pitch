import { prisma } from "@/lib/prisma";
import { cacheDel } from "@/lib/cache";
import { fetchPublicImage } from "@/lib/remote-image";
import { safeHttpUrl } from "@/lib/security";

export function publicImageUrl(item: { id: string; imageType: string; imageUrl: string }) {
  if (item.imageType) return `/api/items/${item.id}/image`;
  return safeHttpUrl(item.imageUrl) ?? "";
}

export async function storeItemImage(itemId: string, bytes: Uint8Array, type: string) {
  const data = { bytes: Buffer.from(bytes), type };
  await prisma.itemImage.upsert({
    where: { itemId },
    create: { itemId, ...data },
    update: data,
  });
  const item = await prisma.wishlistItem.update({
    where: { id: itemId },
    data: { imageType: type },
    select: { owner: { select: { handle: true } } },
  });
  if (item.owner) await cacheDel(`profile:${item.owner.handle}`);
}

/** Keeps a copy of a shop photo so the thumbnail still shows if that CDN refuses a later request. */
export async function rememberProductImage(itemId: string, imageUrl: string) {
  const image = await fetchPublicImage(imageUrl);
  if (!image) return false;
  await storeItemImage(itemId, image.bytes, image.type);
  return true;
}
