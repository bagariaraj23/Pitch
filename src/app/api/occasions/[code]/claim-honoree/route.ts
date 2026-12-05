import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { error, json } from "@/lib/http";

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const { code } = await context.params;
  const occasion = await prisma.occasion.findUnique({ where: { code } });
  if (!occasion) return error("That occasion link does not exist.", 404);
  if (occasion.honoreeId && occasion.honoreeId !== viewer.id) {
    return error(`${occasion.honoreeName} is already the receiver.`, 409);
  }

  await prisma.$transaction([
    prisma.occasion.update({
      where: { id: occasion.id },
      data: { honoreeId: viewer.id, honoreeName: viewer.displayName },
    }),
    prisma.occasionMember.upsert({
      where: { occasionId_userId: { occasionId: occasion.id, userId: viewer.id } },
      update: { role: "HONOREE" },
      create: { occasionId: occasion.id, userId: viewer.id, role: "HONOREE" },
    }),
  ]);

  return json({ ok: true });
}
