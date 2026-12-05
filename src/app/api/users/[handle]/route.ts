import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { cacheGet, cacheSet } from "@/lib/cache";
import { error, json } from "@/lib/http";
import { safeHttpUrl } from "@/lib/security";

export async function GET(request: Request, context: { params: Promise<{ handle: string }> }) {
  const { handle } = await context.params;
  const viewer = await getViewer(request);
  const cacheKey = `profile:${handle}`;
  if (!viewer) {
    const cached = await cacheGet(cacheKey);
    if (cached) return json(JSON.parse(cached));
  }

  const user = await prisma.user.findUnique({
    where: { handle },
    include: {
      items: {
        where: { occasionId: null, status: { not: "REMOVED" } },
        orderBy: { createdAt: "desc" },
        include: { claims: { where: { status: "active" }, include: { claimer: { select: { displayName: true, handle: true, id: true } } } } },
      },
    },
  });
  if (!user) return error("We could not find that person.", 404);

  const isSelf = viewer?.id === user.id;
  const wishes = user.items.map((item) => {
    const claim = item.claims[0] ?? null;
    const selected = item.status === "CLAIMED" || item.status === "PURCHASED";
    return {
      id: item.id,
      title: item.title,
      url: safeHttpUrl(item.url),
      note: item.note,
      amountPaise: item.amountPaise,
      priceBand: item.priceBand,
      status: selected ? "SELECTED" : item.status,
      youSelected: Boolean(viewer && claim?.claimerId === viewer.id),
      claimer: isSelf && claim ? { displayName: claim.claimer.displayName, handle: claim.claimer.handle } : null,
    };
  });

  const payload = {
    profile: {
      handle: user.handle,
      displayName: user.displayName,
      bio: user.bio,
      likes: user.likes,
      dislikes: user.dislikes,
      sizes: user.sizes,
      city: user.city,
      isSelf,
    },
    wishes,
  };
  if (!viewer) await cacheSet(cacheKey, JSON.stringify(payload));
  return json(payload);
}
