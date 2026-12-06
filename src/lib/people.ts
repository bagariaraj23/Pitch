import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/auth";
import { publicImageUrl } from "@/lib/item-image";
import { safeHttpUrl } from "@/lib/security";

const filled = [
  { bio: { not: "" } },
  { likes: { not: "" } },
  { dislikes: { not: "" } },
  { giftNote: { not: "" } },
  { avatarType: { not: "" } },
  { items: { some: { occasionId: null, status: { not: "REMOVED" as const } } } },
];

export async function peopleFor(viewerId: string, query: string) {
  const shared = await prisma.occasionMember.findMany({
    where: { occasion: { members: { some: { userId: viewerId } } }, NOT: { userId: viewerId } },
    select: { userId: true },
    distinct: ["userId"],
  });
  const friendIds = [...new Set(shared.map((row) => row.userId))];
  const text = query.trim();
  const handle = slugify(text);
  const users = await prisma.user.findMany({
    where: {
      AND: [
        { id: { not: viewerId } },
        text
          ? {
              OR: [
                { displayName: { contains: text, mode: "insensitive" } },
                { city: { contains: text, mode: "insensitive" } },
                { likes: { contains: text, mode: "insensitive" } },
                { dislikes: { contains: text, mode: "insensitive" } },
                { bio: { contains: text, mode: "insensitive" } },
                ...(handle ? [{ handle: { contains: handle, mode: "insensitive" as const } }] : []),
              ],
            }
          : {},
        {
          OR: [
            ...(friendIds.length ? [{ id: { in: friendIds } }] : []),
            { listed: true, OR: filled },
          ],
        },
      ],
    },
    select: {
      id: true,
      handle: true,
      displayName: true,
      bio: true,
      likes: true,
      dislikes: true,
      city: true,
      giftNote: true,
      avatarType: true,
      birthdayDay: true,
      birthdayMonth: true,
      items: {
        where: { occasionId: null, status: { not: "REMOVED" } },
        orderBy: { createdAt: "desc" },
        take: 3,
        select: { id: true, title: true, url: true, imageUrl: true, imageType: true, amountPaise: true, merchant: true },
      },
    },
    take: 48,
  });

  const friends = new Set(friendIds);
  return users
    .map((user) => ({
      handle: user.handle,
      displayName: user.displayName,
      bio: user.bio,
      likes: user.likes,
      dislikes: user.dislikes,
      city: user.city,
      giftNote: user.giftNote,
      hasAvatar: Boolean(user.avatarType),
      birthdayDay: user.birthdayDay,
      birthdayMonth: user.birthdayMonth,
      friend: friends.has(user.id),
      wishes: user.items.map((item) => ({
        id: item.id,
        title: item.title,
        url: safeHttpUrl(item.url) ?? "",
        imageUrl: publicImageUrl(item),
        amountPaise: item.amountPaise,
        merchant: item.merchant,
      })),
    }))
    .sort((a, b) => Number(b.friend) - Number(a.friend) || a.displayName.localeCompare(b.displayName));
}
