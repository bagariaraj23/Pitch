import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthService, publicUserSelect, slugify, toPublicUser } from "@/lib/auth";
import { blockedOrigin, error, fromError, withSession } from "@/lib/http";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  email: z.string().trim().min(1, "Enter your email or the name on your account.").max(180),
  password: z.string().min(1, "Enter your password.").max(128),
});

/** Precomputed bcrypt hash so a missing account takes about as long as a real check. */
const DUMMY_PASSWORD_HASH = "$2b$12$okGfk0BBA0IPd/.WKOHfB.HOp7LbU//LJb4rTW2XscwqTcr3erR86";

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error(parsed.error.issues[0]?.message ?? "Enter your email and password.");

  const identifier = parsed.data.email;
  const address = clientAddress(request);
  if (!rateLimit(`login:${address}:${identifier.toLowerCase()}`, 8, 15 * 60 * 1000) || !rateLimit(`login-ip:${address}`, 30, 15 * 60 * 1000)) {
    return error("Too many sign-in attempts. Wait a few minutes.", 429);
  }

  const looksLikeEmail = identifier.includes("@");
  if (looksLikeEmail && !z.string().email().safeParse(identifier).success) {
    return error("Enter a valid email.");
  }

  try {
    const user = looksLikeEmail
      ? await prisma.user.findUnique({ where: { email: identifier.toLowerCase() }, select: { ...publicUserSelect, passwordHash: true } })
      : await prisma.user.findFirst({
          where: { OR: [{ handle: identifier.toLowerCase() }, { handle: slugify(identifier) }] },
          select: { ...publicUserSelect, passwordHash: true },
        });
    const matches = await AuthService.comparePassword(parsed.data.password, user?.passwordHash || DUMMY_PASSWORD_HASH);
    if (!user) {
      return error(
        looksLikeEmail ? "No account uses that email. Create one instead." : "No account uses that name. Create one instead.",
        404,
      );
    }
    if (!user.passwordHash) return error("This account signs in with Google.", 401);
    if (!matches) return error("That password does not match this account.", 401);

    const accessToken = AuthService.generateAccessToken(user);
    const refreshToken = AuthService.generateRefreshToken(user);
    await AuthService.storeRefreshToken(user.id, refreshToken);

    return withSession(
      { user: toPublicUser(user), accessToken, refreshToken },
      accessToken,
      refreshToken,
    );
  } catch (err) {
    return fromError(err);
  }
}
