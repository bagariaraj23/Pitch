import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  if (!(await rateLimit(`unlink-google:${viewer.id}:${clientAddress(request)}`, 8, 60 * 60 * 1000))) {
    return error("Too many attempts. Try again later.", 429);
  }
  if (!viewer.googleLinked) return json({ googleLinked: false });
  if (!viewer.hasPassword) {
    return error("Set a password before removing Google, or this account will have no way to sign in.", 409);
  }

  try {
    await prisma.user.update({ where: { id: viewer.id }, data: { googleSub: null } });
    return json({ googleLinked: false });
  } catch (err) {
    return fromError(err);
  }
}
