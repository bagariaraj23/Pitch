import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { GoogleNotConfiguredError, GoogleVerifyTimeoutError, verifyGoogleIdToken } from "@/lib/google-auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  idToken: z.string().min(20).max(4096),
});

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  if (!(await rateLimit(`link-google:${viewer.id}:${clientAddress(request)}`, 8, 60 * 60 * 1000))) {
    return error("Too many attempts to link Google. Try again later.", 429);
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Google did not return a sign-in token.");

  try {
    const identity = await verifyGoogleIdToken(parsed.data.idToken);
    if (!identity) return error("That Google sign-in could not be checked. Try again.", 401);
    if (identity.email !== viewer.email.toLowerCase()) {
      return error("Use the Google account for this email.");
    }

    const taken = await prisma.user.findUnique({
      where: { googleSub: identity.sub },
      select: { id: true },
    });
    if (taken && taken.id !== viewer.id) {
      return error("This Google account is already used by someone else.", 409);
    }

    await prisma.user.update({
      where: { id: viewer.id },
      data: { googleSub: identity.sub, emailVerified: true },
    });
    return json({ googleLinked: true });
  } catch (err) {
    if (err instanceof GoogleNotConfiguredError) return error(err.message, 503);
    if (err instanceof GoogleVerifyTimeoutError) return error(err.message, 504);
    if (typeof err === "object" && err !== null && "code" in err && (err as { code: string }).code === "P2002") {
      return error("This Google account is already used by someone else.", 409);
    }
    return fromError(err);
  }
}
