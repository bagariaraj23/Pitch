import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthService, sessionUserSelect, shortId, slugify, toPublicUser } from "@/lib/auth";
import { GoogleNotConfiguredError, GoogleVerifyTimeoutError, googleClientIds, verifyGoogleIdToken } from "@/lib/google-auth";
import { blockedOrigin, error, fromError, json, withSession } from "@/lib/http";
import { cleanText } from "@/lib/security";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  idToken: z.string().min(20).max(4096),
});

function displayNameFrom(name: string, email: string) {
  const cleaned = cleanText(name, 60);
  if (cleaned.length >= 2) return cleaned;
  const local = cleanText(email.split("@")[0] ?? "", 60);
  return local.length >= 2 ? local : "Friend";
}

async function openHandle(name: string) {
  let handle = slugify(name);
  for (let i = 0; i < 5; i += 1) {
    const exists = await prisma.user.findUnique({ where: { handle }, select: { id: true } });
    if (!exists) return handle;
    handle = `${slugify(name)}-${shortId()}`;
  }
  return `${slugify(name)}-${shortId()}`;
}

export async function GET() {
  const [clientId] = googleClientIds();
  return json({ clientId: clientId ?? null });
}

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;

  const address = clientAddress(request);
  if (!(await rateLimit(`google:${address}`, 20, 15 * 60 * 1000))) {
    return error("Too many Google sign-in attempts. Wait a few minutes.", 429);
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Google did not return a sign-in token.");

  try {
    const identity = await verifyGoogleIdToken(parsed.data.idToken);
    if (!identity) return error("That Google sign-in could not be checked. Try again.", 401);
    if (!(await rateLimit(`google-sub:${identity.sub}`, 8, 15 * 60 * 1000))) {
      return error("Too many Google sign-in attempts. Wait a few minutes.", 429);
    }

    const bySubject = await prisma.user.findUnique({
      where: { googleSub: identity.sub },
      select: sessionUserSelect,
    });
    if (bySubject) return startSession(bySubject);

    const byEmail = await prisma.user.findUnique({
      where: { email: identity.email },
      select: { id: true, googleSub: true, emailVerified: true },
    });
    if (byEmail) {
      if (byEmail.googleSub && byEmail.googleSub !== identity.sub) {
        return error("This email is already linked to a different Google account.", 409);
      }
      // A password alone never proved this inbox. Google just did, so the proven owner takes the account and the old password stops working.
      if (!byEmail.emailVerified) {
        const adopted = await prisma.$transaction(async (tx) => {
          const user = await tx.user.update({
            where: { id: byEmail.id },
            data: {
              googleSub: identity.sub,
              emailVerified: true,
              passwordHash: null,
              sessionVersion: { increment: 1 },
            },
            select: sessionUserSelect,
          });
          await tx.jWTRefreshToken.deleteMany({ where: { userId: byEmail.id } });
          return user;
        });
        return startSession(adopted);
      }
      return error("An account already uses this email. Sign in with your password, then link Google from your page.", 409);
    }

    const displayName = displayNameFrom(identity.name, identity.email);
    const handle = await openHandle(displayName);
    const user = await prisma.user.create({
      data: {
        email: identity.email,
        displayName,
        handle,
        listed: false,
        passwordHash: null,
        googleSub: identity.sub,
        emailVerified: true,
        accountReady: false,
      },
      select: sessionUserSelect,
    });
    return startSession(user, 201);
  } catch (err) {
    if (err instanceof GoogleNotConfiguredError) return error(err.message, 503);
    if (err instanceof GoogleVerifyTimeoutError) return error(err.message, 504);
    if (typeof err === "object" && err !== null && "code" in err && (err as { code: string }).code === "P2002") {
      return error("An account already uses this email. Sign in with your password, then link Google from your page.", 409);
    }
    return fromError(err);
  }
}

function startSession(user: Parameters<typeof toPublicUser>[0], status = 200) {
  const accessToken = AuthService.generateAccessToken(user);
  const refreshToken = AuthService.generateRefreshToken(user);
  return AuthService.storeRefreshToken(user.id, refreshToken).then(() =>
    withSession({ user: toPublicUser(user), accessToken, refreshToken }, accessToken, refreshToken, status),
  );
}
