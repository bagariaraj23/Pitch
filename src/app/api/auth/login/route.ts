import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthService, toPublicUser } from "@/lib/auth";
import { error, withSession } from "@/lib/http";

const bodySchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Enter the email and password.");

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !(await AuthService.comparePassword(parsed.data.password, user.passwordHash))) {
    return error("That email and password do not match.", 401);
  }

  const accessToken = AuthService.generateAccessToken(user);
  const refreshToken = AuthService.generateRefreshToken(user);
  await AuthService.storeRefreshToken(user.id, refreshToken);

  return withSession(
    { user: toPublicUser(user), accessToken, refreshToken },
    accessToken,
    refreshToken,
  );
}
