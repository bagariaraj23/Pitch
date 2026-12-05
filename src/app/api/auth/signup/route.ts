import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthService, shortId, slugify, toPublicUser } from "@/lib/auth";
import { error, withSession } from "@/lib/http";

const bodySchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  email: z.string().trim().email(),
  password: z.string().min(8).max(80),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Use your name, a real email, and a password of at least 8 characters.");

  const email = parsed.data.email.toLowerCase();
  const taken = await prisma.user.findUnique({ where: { email } });
  if (taken) return error("That email already has an account. Sign in instead.", 409);

  let handle = slugify(parsed.data.displayName);
  for (let i = 0; i < 5; i += 1) {
    const exists = await prisma.user.findUnique({ where: { handle } });
    if (!exists) break;
    handle = `${slugify(parsed.data.displayName)}-${shortId()}`;
  }

  const user = await prisma.user.create({
    data: {
      email,
      displayName: parsed.data.displayName,
      handle,
      passwordHash: await AuthService.hashPassword(parsed.data.password),
    },
  });

  const accessToken = AuthService.generateAccessToken(user);
  const refreshToken = AuthService.generateRefreshToken(user);
  await AuthService.storeRefreshToken(user.id, refreshToken);

  return withSession(
    { user: toPublicUser(user), accessToken, refreshToken },
    accessToken,
    refreshToken,
  );
}
