import { createHash, randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const JWT_SECRET = process.env.JWT_SECRET?.trim() || randomBytes(32).toString("hex");
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET?.trim() || randomBytes(32).toString("hex");

export interface JWTPayload {
  userId: string;
  email: string;
}

const userSelect = {
  id: true,
  email: true,
  handle: true,
  displayName: true,
  bio: true,
  likes: true,
  dislikes: true,
  sizes: true,
  city: true,
  createdAt: true,
} as const;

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
  };
}

export class AuthService {
  static generateAccessToken(user: Pick<User, "id" | "email">) {
    return jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: "24h" });
  }

  static generateRefreshToken(user: Pick<User, "id" | "email">) {
    return jwt.sign({ userId: user.id, email: user.email }, JWT_REFRESH_SECRET, {
      expiresIn: "30d",
      jwtid: randomUUID(),
    });
  }

  static verifyAccessToken(token: string): JWTPayload | null {
    try {
      return jwt.verify(token, JWT_SECRET) as JWTPayload;
    } catch {
      return null;
    }
  }

  static verifyRefreshToken(token: string): JWTPayload | null {
    try {
      return jwt.verify(token, JWT_REFRESH_SECRET) as JWTPayload;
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

  static async storeRefreshToken(userId: string, refreshToken: string) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    await prisma.jWTRefreshToken.create({
      data: { userId, refreshToken, expiresAt },
    });
  }

  static async consumeRefreshToken(refreshToken: string) {
    const row = await prisma.jWTRefreshToken.findUnique({
      where: { refreshToken },
      include: { user: true },
    });
    if (!row || row.expiresAt < new Date()) {
      if (row) {
        await prisma.jWTRefreshToken.delete({ where: { id: row.id } }).catch(() => undefined);
      }
      return null;
    }
    return row.user;
  }

  static async revokeRefreshToken(refreshToken: string) {
    await prisma.jWTRefreshToken.deleteMany({ where: { refreshToken } });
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
  return userFromToken(jar.get("pitch_access")?.value);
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

export const ACCESS_COOKIE = "pitch_access";
export const REFRESH_COOKIE = "pitch_refresh";
