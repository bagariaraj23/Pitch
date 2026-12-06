import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthService, sessionUserSelect, shortId, slugify, toPublicUser } from "@/lib/auth";
import { blockedOrigin, error, fromError, withSession } from "@/lib/http";
import { passwordSchema } from "@/lib/password-policy";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  displayName: z.string().trim().min(2, "Name must be at least 2 characters.").max(60, "That name is too long."),
  email: z.string().trim().email("Enter a valid email.").max(180),
  password: passwordSchema,
  ofAge: z.literal(true, { error: "Uphaar is for people who are 16 or older." }),
});

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  if (!rateLimit(`signup:${clientAddress(request)}`, 5, 60 * 60 * 1000)) {
    return error("Too many new accounts from this network. Try again later.", 429);
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return error(parsed.error.issues[0]?.message ?? "Use your name, a real email, and a stronger password.");
  }

  const email = parsed.data.email.toLowerCase();
  try {
    const taken = await prisma.user.findUnique({ where: { email }, select: { googleSub: true, passwordHash: true } });
    if (taken?.googleSub && !taken.passwordHash) return error("This email signs in with Google.", 409);
    if (taken) return error("This email is already in use. Sign in with that account or use a different email.", 409);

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
        listed: false,
        passwordHash: await AuthService.hashPassword(parsed.data.password),
      },
      select: sessionUserSelect,
    });

    const accessToken = AuthService.generateAccessToken(user);
    const refreshToken = AuthService.generateRefreshToken(user);
    await AuthService.storeRefreshToken(user.id, refreshToken);

    return withSession(
      { user: toPublicUser(user), accessToken, refreshToken },
      accessToken,
      refreshToken,
      201,
    );
  } catch (err) {
    if (typeof err === "object" && err !== null && "code" in err && (err as { code: string }).code === "P2002") {
      return error("This email is already in use. Sign in with that account or use a different email.", 409);
    }
    return fromError(err);
  }
}
