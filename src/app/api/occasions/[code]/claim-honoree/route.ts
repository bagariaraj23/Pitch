import { z } from "zod";
import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { claimHonoree } from "@/lib/occasions";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({ token: z.string().min(20).max(200).optional() });

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  if (!(await rateLimit(`claim-honoree:${viewer.id}:${clientAddress(request)}`, 10, 60 * 60 * 1000))) {
    return error("Too many attempts. Try again later.", 429);
  }
  const { code } = await context.params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  try {
    await claimHonoree(code, viewer, parsed.success ? parsed.data.token : null);
    return json({ ok: true });
  } catch (err) {
    return fromError(err);
  }
}
