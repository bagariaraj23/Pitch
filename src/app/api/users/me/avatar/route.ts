import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { cacheDel } from "@/lib/cache";
import { sniffImage, stripImageMetadata } from "@/lib/avatar";
import { blockedOrigin, error, json } from "@/lib/http";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  if (!(await rateLimit(`avatar:${viewer.id}:${clientAddress(request)}`, 12, 60 * 60 * 1000))) {
    return error("Too many pictures. Wait a little.", 429);
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File)) return error("Choose a picture.");
  if (file.size > 1_200_000) return error("Use a picture under 1.2 MB.");
  const cleaned = stripImageMetadata(new Uint8Array(await file.arrayBuffer()));
  const type = cleaned ? sniffImage(cleaned) : null;
  if (!cleaned || !type) return error("Use a JPEG, PNG, or WebP picture.");

  await prisma.user.update({
    where: { id: viewer.id },
    data: { avatarBytes: Buffer.from(cleaned), avatarType: type },
  });
  await cacheDel(`profile:${viewer.handle}`);
  return json({ hasAvatar: true });
}

export async function DELETE(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  await prisma.user.update({
    where: { id: viewer.id },
    data: { avatarBytes: null, avatarType: "" },
  });
  await cacheDel(`profile:${viewer.handle}`);
  return json({ hasAvatar: false });
}
