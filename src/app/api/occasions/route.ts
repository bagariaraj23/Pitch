import { z } from "zod";
import { getViewer } from "@/lib/auth";
import { error, json } from "@/lib/http";
import { createOccasion, listOccasionsFor } from "@/lib/occasions";
import { rupeesToPaise } from "@/lib/money";

const bodySchema = z.object({
  title: z.string().trim().min(3).max(80),
  occasionType: z.enum(["FAREWELL", "BIRTHDAY", "WEDDING", "ANNIVERSARY", "SECRET_SANTA", "KITTY", "TRIP_RETURN", "OTHER"]),
  setting: z.enum(["OFFICE", "PERSONAL", "FAMILY", "SMALL_GATHERING", "OTHER"]),
  note: z.string().max(400).optional().default(""),
  eventAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  honoreeName: z.string().trim().min(2).max(60),
  potPrivacy: z.enum(["NAMED", "ANONYMOUS"]),
  suggestedRupees: z.array(z.number().positive()).min(1).max(4),
  targetRupees: z.number().positive().nullable().optional(),
  selfHonoree: z.boolean().optional().default(false),
});

export async function GET(request: Request) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to see your occasions.", 401);
  return json({ occasions: await listOccasionsFor(viewer.id) });
}

export async function POST(request: Request) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to start an occasion.", 401);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Fill in the occasion title, who it is for, and whether the pot is anonymous.");

  const occasion = await createOccasion({
    organizerId: viewer.id,
    title: parsed.data.title,
    occasionType: parsed.data.occasionType,
    setting: parsed.data.setting,
    note: parsed.data.note,
    eventAt: parsed.data.eventAt ?? null,
    honoreeName: parsed.data.selfHonoree ? viewer.displayName : parsed.data.honoreeName,
    potPrivacy: parsed.data.potPrivacy,
    suggestedPaise: parsed.data.suggestedRupees.map(rupeesToPaise),
    targetPaise: parsed.data.targetRupees ? rupeesToPaise(parsed.data.targetRupees) : null,
    selfHonoree: parsed.data.selfHonoree,
  });

  return json({ code: occasion.code }, 201);
}
