import { createHash, randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const secretGlobals = globalThis as typeof globalThis & { __uphaarSecrets?: Record<string, string> };

function signingSecret(name: "JWT_SECRET" | "JWT_REFRESH_SECRET") {
  const configured = process.env[name]?.trim();
  if (configured && configured.length >= 32) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Sign-in is not configured.");
  }
  if (configured && configured.length >= 16) return configured;
  secretGlobals.__uphaarSecrets ??= {};
  secretGlobals.__uphaarSecrets[name] ??= randomBytes(32).toString("hex");
  return secretGlobals.__uphaarSecrets[name];
}

export interface JWTPayload {
  userId: string;
  email: string;
}

export const publicUserSelect = {
  id: true,
  email: true,
  handle: true,
  displayName: true,
  bio: true,
  likes: true,
  dislikes: true,
  sizes: true,
  city: true,
  giftNote: true,
  birthdayDay: true,
  birthdayMonth: true,
  avatarType: true,
  listed: true,
  accountReady: true,
  createdAt: true,
} as const;

/** The signed-in person. Password hash and Google subject stay off the JSON. */
export const sessionUserSelect = {
  ...publicUserSelect,
  passwordHash: true,
  googleSub: true,
} as const;

const userSelect = sessionUserSelect;

export type PublicUser = {
  id: string;
  email: string;
  handle: string;
  displayName: string;
  bio: string;
  likes: string;
  dislikes: string;
  sizes: string;
  city: string;
  giftNote: string;
  birthdayDay: number | null;
  birthdayMonth: number | null;
  hasAvatar: boolean;
  listed: boolean;
  accountReady: boolean;
  hasPassword: boolean;
  googleLinked: boolean;
};

export function toPublicUser(user: {
  id: string;
  email: string;
  handle: string;
  displayName: string;
  bio: string;
  likes: string;
  dislikes: string;
  sizes: string;
  city: string;
  giftNote: string;
  birthdayDay: number | null;
  birthdayMonth: number | null;
  avatarType?: string;
  hasAvatar?: boolean;
  listed?: boolean;
  accountReady?: boolean;
  passwordHash?: string | null;
  googleSub?: string | null;
  hasPassword?: boolean;
  googleLinked?: boolean;
}): PublicUser {
  return {
    id: user.id,
    email: user.email,
    handle: user.handle,
    displayName: user.displayName,
    bio: user.bio,
    likes: user.likes,
    dislikes: user.dislikes,
    sizes: user.sizes,
    city: user.city,
    giftNote: user.giftNote,
    birthdayDay: user.birthdayDay,
    birthdayMonth: user.birthdayMonth,
    hasAvatar: user.hasAvatar ?? Boolean(user.avatarType),
    listed: user.listed ?? false,
    accountReady: user.accountReady ?? true,
    hasPassword: user.hasPassword ?? Boolean(user.passwordHash),
    googleLinked: user.googleLinked ?? Boolean(user.googleSub),
  };
}

export class AuthService {
  static generateAccessToken(user: Pick<User, "id" | "email">) {
    return jwt.sign({ userId: user.id, email: user.email }, signingSecret("JWT_SECRET"), { expiresIn: "24h" });
  }

  static generateRefreshToken(user: Pick<User, "id" | "email">) {
    return jwt.sign({ userId: user.id, email: user.email }, signingSecret("JWT_REFRESH_SECRET"), {
      expiresIn: "30d",
      jwtid: randomUUID(),
    });
  }

  static verifyAccessToken(token: string): JWTPayload | null {
    try {
      return jwt.verify(token, signingSecret("JWT_SECRET")) as JWTPayload;
    } catch {
      return null;
    }
  }

  static verifyRefreshToken(token: string): JWTPayload | null {
    try {
      return jwt.verify(token, signingSecret("JWT_REFRESH_SECRET")) as JWTPayload;
    } catch {
      return null;
    }
  }

  static hashPassword(password: string) {
    return bcrypt.hash(password, 12);
  }

  static comparePassword(password: string, hash: string) {
    return bcrypt.compare(password, hash);
  }

  static refreshHash(refreshToken: string) {
    return createHash("sha256").update(refreshToken).digest("hex");
  }

  static async storeRefreshToken(userId: string, refreshToken: string) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    await prisma.jWTRefreshToken.create({
      data: { userId, refreshToken: AuthService.refreshHash(refreshToken), expiresAt },
    });
  }

  /** Deletes the stored hash. A second use of the same token finds nothing. */
  static async consumeRefreshToken(refreshToken: string) {
    const hash = AuthService.refreshHash(refreshToken);
    return prisma.$transaction(async (tx) => {
      const row = await tx.jWTRefreshToken.findUnique({
        where: { refreshToken: hash },
        include: { user: { select: userSelect } },
      });
      if (!row || row.expiresAt < new Date()) {
        if (row) await tx.jWTRefreshToken.delete({ where: { id: row.id } });
        return null;
      }
      await tx.jWTRefreshToken.delete({ where: { id: row.id } });
      return row.user;
    });
  }

  static async revokeRefreshToken(refreshToken: string) {
    await prisma.jWTRefreshToken.deleteMany({ where: { refreshToken: AuthService.refreshHash(refreshToken) } });
  }

  static async revokeAllRefreshTokens(userId: string) {
    await prisma.jWTRefreshToken.deleteMany({ where: { userId } });
  }
}

async function userFromToken(token: string | undefined | null) {
  if (!token) return null;
  const payload = AuthService.verifyAccessToken(token);
  if (!payload) return null;
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: userSelect,
  });
  return user ? toPublicUser(user) : null;
}

export async function getViewer(request?: Request): Promise<PublicUser | null> {
  const header = request?.headers.get("authorization");
  if (header?.toLowerCase().startsWith("bearer ")) {
    const fromHeader = await userFromToken(header.slice(7).trim());
    if (fromHeader) return fromHeader;
  }
  const jar = await cookies();
  return userFromToken(jar.get("uphaar_access")?.value);
}

export function slugify(value: string) {
  const base = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  return base || "gift";
}

export function shortId() {
  return createHash("sha1").update(randomUUID()).digest("hex").slice(0, 5);
}

export const ACCESS_COOKIE = "uphaar_access";
export const REFRESH_COOKIE = "uphaar_refresh";
