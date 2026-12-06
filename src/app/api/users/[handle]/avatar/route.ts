import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { profileVisibleTo } from "@/lib/visibility";

export async function GET(request: Request, context: { params: Promise<{ handle: string }> }) {
  const { handle } = await context.params;
  const viewer = await getViewer(request);
  const user = await prisma.user.findUnique({
    where: { handle },
    select: { id: true, listed: true, avatarBytes: true, avatarType: true },
  });
  if (!user?.avatarBytes || !user.avatarType || !(await profileVisibleTo(viewer?.id ?? null, user))) {
    return new Response(null, { status: 404 });
  }
  return new Response(Buffer.from(user.avatarBytes), {
    headers: {
      "content-type": user.avatarType,
      "cache-control": user.listed ? "public, max-age=300" : "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
