import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, json } from "@/lib/http";
import { cleanText } from "@/lib/security";

const bodySchema = z.object({
  note: z.string().max(400).optional().default(""),
});

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const { code } = await context.params;
  const occasion = await prisma.occasion.findUnique({
    where: { code },
    include: { contributions: { where: { status: "paid" } } },
  });
  if (!occasion) return error("That occasion link does not exist.", 404);
  if (viewer.id !== occasion.organizerId) return error("Only the organizer can wrap this up.", 403);
  if (occasion.status === "SETTLED") return error("This occasion is already wrapped up.");

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  const note = cleanText(parsed.success ? parsed.data.note : "", 400);
  const total = occasion.contributions.reduce((sum, row) => sum + row.amountPaise, 0);

  await prisma.$transaction([
    prisma.occasion.update({
      where: { id: occasion.id },
      data: { status: "SETTLED", settlementNote: note.trim() },
    }),
    prisma.ledgerEntry.create({
      data: {
        occasionId: occasion.id,
        entryType: "settle",
        amountPaise: total,
        note: note.trim() || "Organizer marked the pot settled",
      },
    }),
  ]);

  return json({ ok: true });
}
