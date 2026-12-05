import { prisma } from "@/lib/prisma";
import { seed } from "../../prisma/seed";

let pending: Promise<void> | null = null;

export function ensureDemo() {
  pending ??= seedIfEmpty().catch((error) => {
    pending = null;
    console.error("Demo seed failed", error);
  });
  return pending;
}

async function seedIfEmpty() {
  const existing = await prisma.occasion.count();
  if (existing > 0) return;
  await seed();
}
