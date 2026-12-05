import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthService, toPublicUser } from "@/lib/auth";
import { blockedOrigin, error, fromError, withSession } from "@/lib/http";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(1).max(128),
});

/** Precomputed bcrypt hash so a missing account takes about as long as a real check. */
const DUMMY_PASSWORD_HASH = "$2b$12$okGfk0BBA0IPd/.WKOHfB.HOp7LbU//LJb4rTW2XscwqTcr3erR86";

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Enter the email and password.");

  const email = parsed.data.email.toLowerCase();
  const address = clientAddress(request);
  if (!rateLimit(`login:${address}:${email}`, 8, 15 * 60 * 1000) || !rateLimit(`login-ip:${address}`, 30, 15 * 60 * 1000)) {
    return error("Too many sign-in attempts. Wait a few minutes.", 429);
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    const hash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
    const matches = await AuthService.comparePassword(parsed.data.password, hash);
    if (!user || !matches) return error("That email and password do not match.", 401);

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
