import { AuthService, toPublicUser, type PublicUser } from "@/lib/auth";

export type RotatedSession =
  | { status: "ok"; user: PublicUser; accessToken: string; refreshToken: string }
  | { status: "race" }
  | { status: "invalid" };

/** One refresh token becomes one new pair. A second use inside a few seconds is a race, not theft. */
export async function rotateSession(refreshToken: string): Promise<RotatedSession> {
  const payload = AuthService.verifyRefreshToken(refreshToken);
  const consumed = payload ? await AuthService.consumeRefreshToken(refreshToken) : { status: "invalid" as const };
  if (consumed.status === "race") return { status: "race" };
  if (consumed.status === "reuse" && payload) {
    await AuthService.revokeAllRefreshTokens(payload.userId);
  }
  if (consumed.status !== "ok") return { status: "invalid" };
  const accessToken = AuthService.generateAccessToken(consumed.user);
  const nextRefresh = AuthService.generateRefreshToken(consumed.user);
  await AuthService.storeRefreshToken(consumed.user.id, nextRefresh);
  return { status: "ok", user: toPublicUser(consumed.user), accessToken, refreshToken: nextRefresh };
}
