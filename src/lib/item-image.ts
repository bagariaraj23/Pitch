import { prisma } from "@/lib/prisma";
import { cacheDel } from "@/lib/cache";
import { destroyPrivateImage, uploadPrivateImage } from "@/lib/cloudinary";
import { fetchPublicImage } from "@/lib/remote-image";
import { safeHttpUrl } from "@/lib/security";

export function publicImageUrl(item: { id: string; imageType: string; imageUrl: string }, occasionCode?: string) {
  if (item.imageType) {
    const path = `/api/items/${item.id}/image`;
    if (!occasionCode) return path;
    return `${path}?code=${encodeURIComponent(occasionCode)}`;
  }
  return safeHttpUrl(item.imageUrl) ?? "";
}

/**
 * Who may receive the stored photo. A listed page is public. An occasion photo
 * needs the list link or a person already on that list. Anything else stays hidden.
 */
export function itemPhotoAccess(input: {
  status: string;
  hasImage: boolean;
  personal: boolean;
  ownerListed: boolean;
  profileVisible: boolean;
  onOccasion: boolean;
  codeMatches: boolean;
}) {
  if (input.status === "REMOVED" || !input.hasImage) return "hidden" as const;
  if (input.personal) {
    if (!input.profileVisible) return "hidden" as const;
    return input.ownerListed ? ("public" as const) : ("private" as const);
  }
  if (input.onOccasion || input.codeMatches) return "private" as const;
  return "hidden" as const;
}

export async function storeItemImage(itemId: string, bytes: Uint8Array, type: string) {
  const previous = await prisma.itemImage.findUnique({ where: { itemId }, select: { publicId: true } });
  let publicId = "";
  try {
    publicId = await uploadPrivateImage("items", itemId, bytes, type);
  } catch {
    publicId = "";
  }
  const kept = publicId ? null : Buffer.from(bytes);
  await prisma.itemImage.upsert({
    where: { itemId },
    create: { itemId, bytes: kept, type, publicId },
    update: { bytes: kept, type, publicId },
  });
  if (publicId && previous?.publicId && previous.publicId !== publicId) await destroyPrivateImage(previous.publicId);
  const item = await prisma.wishlistItem.update({
    where: { id: itemId },
    data: { imageType: type },
    select: { owner: { select: { handle: true } } },
  });
  if (item.owner) await cacheDel(`profile:${item.owner.handle}`);
}

/** Drops a stored product photo from Cloudinary and from the database row. */
export async function releaseItemImage(itemId: string) {
  const image = await prisma.itemImage.findUnique({ where: { itemId }, select: { publicId: true } });
  if (image?.publicId) await destroyPrivateImage(image.publicId);
  await prisma.itemImage.deleteMany({ where: { itemId } });
  await prisma.wishlistItem.update({ where: { id: itemId }, data: { imageType: "" } });
}

/** Keeps a copy of a shop photo so the thumbnail still shows if that CDN refuses a later request. */
export async function rememberProductImage(itemId: string, imageUrl: string) {
  const image = await fetchPublicImage(imageUrl);
  if (!image) return false;
  await storeItemImage(itemId, image.bytes, image.type);
  return true;
}
