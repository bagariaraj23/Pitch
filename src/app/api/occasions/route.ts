import { z } from "zod";
import { getViewer } from "@/lib/auth";
import { blockedOrigin, error, fromError, json } from "@/lib/http";
import { createOccasion, listOccasionsFor } from "@/lib/occasions";
import { rupeesToPaise } from "@/lib/money";
import { rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  title: z.string().trim().min(3).max(80),
  occasionType: z.enum([
    "FAREWELL",
    "BIRTHDAY",
    "WEDDING",
    "ANNIVERSARY",
    "SECRET_SANTA",
    "KITTY",
    "TRIP_RETURN",
    "OTHER",
    "GRADUATION",
    "NEW_BABY",
    "HOUSEWARMING",
    "WISHLIST",
    "FUND",
  ]),
  setting: z.enum(["OFFICE", "PERSONAL", "FAMILY", "SMALL_GATHERING", "OTHER"]).optional().default("PERSONAL"),
  note: z.string().max(400).optional().default(""),
  eventAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  honoreeName: z.string().trim().min(2).max(60),
  potPrivacy: z.enum(["NAMED", "ANONYMOUS"]),
  suggestedRupees: z.array(z.number().int().min(10).max(500000)).min(1).max(4),
  targetRupees: z.number().int().min(10).max(1000000).nullable().optional(),
  selfHonoree: z.boolean().optional().default(false),
  honoreeEmail: z.string().trim().email().max(180).optional(),
  linkedHandle: z.string().trim().min(2).max(40).optional(),
});

export async function GET(request: Request) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to see your occasions.", 401);
  return json({ occasions: await listOccasionsFor(viewer.id) });
}

export async function POST(request: Request) {
  const blocked = blockedOrigin(request);
  if (blocked) return blocked;
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in to start an occasion.", 401);
  if (!(await rateLimit(`list:${viewer.id}`, 6, 60 * 60 * 1000))) {
    return error("Too many new lists. Wait a while.", 429);
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Name the list, say who it is for, and choose whether the pot names people.");
  const groupList = parsed.data.occasionType === "SECRET_SANTA" || parsed.data.occasionType === "KITTY" || parsed.data.occasionType === "FUND" || parsed.data.occasionType === "TRIP_RETURN";
  if (!parsed.data.selfHonoree && !groupList && !parsed.data.honoreeEmail && !parsed.data.linkedHandle) {
    return error("Add their email, or pick their Uphaar page. Only that person can claim the list.");
  }

  try {
    const { occasion, receiverClaimToken } = await createOccasion({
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
      honoreeEmail: parsed.data.selfHonoree ? null : parsed.data.honoreeEmail ?? null,
      linkedHandle: parsed.data.selfHonoree ? null : parsed.data.linkedHandle ?? null,
    });

    return json(
      {
        code: occasion.code,
        receiverClaimToken,
      },
      201,
    );
  } catch (err) {
    return fromError(err);
  }
}
