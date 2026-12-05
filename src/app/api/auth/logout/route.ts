import { cookies } from "next/headers";
import { AuthService, REFRESH_COOKIE } from "@/lib/auth";
import { clearSession } from "@/lib/http";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { refreshToken?: string };
  const jar = await cookies();
  const refreshToken = body.refreshToken || jar.get(REFRESH_COOKIE)?.value;
  if (refreshToken) await AuthService.revokeRefreshToken(refreshToken);
  return clearSession();
}
