import { databaseStore } from "@/lib/database-url";
import { prisma } from "@/lib/prisma";
import { json } from "@/lib/http";
import { razorpayReady } from "@/lib/payments";
import { cloudinaryConfigured } from "@/lib/cloudinary";
import { redisConfigured } from "@/lib/redis";

export async function GET() {
  let database = "ok";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = "down";
  }
  return json({
    ok: database === "ok",
    database,
    store: databaseStore(),
    payments: razorpayReady() ? "ready" : "off",
    cache: redisConfigured() ? "redis" : "memory",
    media: cloudinaryConfigured() ? "cloudinary" : "database",
  });
}
