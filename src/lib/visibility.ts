import { prisma } from "@/lib/prisma";

/** A page is public only after the person lists it. People who already share a list can still open it. */
export async function profileVisibleTo(viewerId: string | null, user: { id: string; listed: boolean }) {
  if (user.listed) return true;
  if (!viewerId) return false;
  if (viewerId === user.id) return true;
  const shared = await prisma.occasionMember.findFirst({
    where: {
      userId: viewerId,
      occasion: { members: { some: { userId: user.id } } },
    },
    select: { userId: true },
  });
  return Boolean(shared);
}
