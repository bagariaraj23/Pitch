import { prisma } from "@/lib/prisma";
import { getViewer, slugify } from "@/lib/auth";
import { error, json } from "@/lib/http";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to find someone.", 401);
  if (!(await rateLimit(`search:${viewer.id}:${clientAddress(request)}`, 40, 60 * 1000))) {
    return error("Too many searches. Wait a moment.", 429);
  }
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 40) return json({ people: [] });
  const handle = slugify(query);
  const people = await prisma.user.findMany({
    where: {
      listed: true,
      id: { not: viewer.id },
      OR: [
        { displayName: { contains: query, mode: "insensitive" } },
        ...(handle ? [{ handle: { contains: handle, mode: "insensitive" as const } }] : []),
      ],
    },
    select: { handle: true, displayName: true, city: true, avatarType: true },
    orderBy: { displayName: "asc" },
    take: 8,
  });
  return json({
    people: people.map((person) => ({
      handle: person.handle,
      displayName: person.displayName,
      city: person.city,
      hasAvatar: Boolean(person.avatarType),
    })),
  });
}
