import { z } from "zod";
import { cookies } from "next/headers";
import { AuthService, REFRESH_COOKIE, toPublicUser } from "@/lib/auth";
import { blockedOrigin, error, fromError, withSession } from "@/lib/http";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({ refreshToken: z.string().min(10).max(4000) }).partial();

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  if (!rateLimit(`refresh:${clientAddress(request)}`, 30, 15 * 60 * 1000)) {
    return error("Too many refresh attempts.", 429);
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  const jar = await cookies();
  const refreshToken = parsed.success
    ? parsed.data.refreshToken ?? jar.get(REFRESH_COOKIE)?.value
    : jar.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return error("Sign in again.", 401);

  try {
    const payload = AuthService.verifyRefreshToken(refreshToken);
    const user = payload ? await AuthService.consumeRefreshToken(refreshToken) : null;
    if (!user) {
      if (payload) await AuthService.revokeAllRefreshTokens(payload.userId);
      return error("Sign in again.", 401);
    }

    const accessToken = AuthService.generateAccessToken(user);
    const nextRefresh = AuthService.generateRefreshToken(user);
    await AuthService.storeRefreshToken(user.id, nextRefresh);

    return withSession(
      { user: toPublicUser(user), accessToken, refreshToken: nextRefresh },
      accessToken,
      nextRefresh,
    );
  } catch (err) {
    return fromError(err);
  }
}
