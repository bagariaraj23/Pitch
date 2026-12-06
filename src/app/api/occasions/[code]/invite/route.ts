import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { refreshReceiverInvite } from "@/lib/occasions";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  if (!(await rateLimit(`invite:${viewer.id}:${clientAddress(request)}`, 8, 60 * 60 * 1000))) {
    return error("Too many new links. Wait a little.", 429);
  }
  const { code } = await context.params;
  try {
    const receiverClaimToken = await refreshReceiverInvite(code, viewer.id);
    return json({ receiverClaimToken });
  } catch (err) {
    return fromError(err);
  }
}
