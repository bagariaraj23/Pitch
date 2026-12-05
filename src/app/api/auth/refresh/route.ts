import { z } from "zod";
import { cookies } from "next/headers";
import { AuthService, REFRESH_COOKIE, toPublicUser } from "@/lib/auth";
import { error, withSession } from "@/lib/http";

const bodySchema = z.object({ refreshToken: z.string().min(10) }).partial();

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  const jar = await cookies();
  const refreshToken = parsed.success ? parsed.data.refreshToken ?? jar.get(REFRESH_COOKIE)?.value : jar.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return error("Sign in again.", 401);

  const payload = AuthService.verifyRefreshToken(refreshToken);
  const user = payload ? await AuthService.consumeRefreshToken(refreshToken) : null;
  if (!user) return error("Sign in again.", 401);

  await AuthService.revokeRefreshToken(refreshToken);
  const accessToken = AuthService.generateAccessToken(user);
  const nextRefresh = AuthService.generateRefreshToken(user);
  await AuthService.storeRefreshToken(user.id, nextRefresh);

  return withSession(
    { user: toPublicUser(user), accessToken, refreshToken: nextRefresh },
    accessToken,
    nextRefresh,
  );
}
