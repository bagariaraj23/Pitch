import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, context: { params: Promise<{ handle: string }> }) {
  const { handle } = await context.params;
  const user = await prisma.user.findUnique({
    where: { handle },
    select: { avatarBytes: true, avatarType: true },
  });
  if (!user?.avatarBytes || !user.avatarType) {
    return new Response(null, { status: 404 });
  }
  return new Response(Buffer.from(user.avatarBytes), {
    headers: {
      "content-type": user.avatarType,
      "cache-control": "public, max-age=300",
      "x-content-type-options": "nosniff",
    },
  });
}
