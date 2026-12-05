import type { ItemKind, ItemPriority, OccasionSetting, OccasionType, PotPrivacy } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bandForAmount } from "@/lib/money";
import { shortId, slugify, type PublicUser } from "@/lib/auth";

const person = { select: { id: true, handle: true, displayName: true } };

export type ViewerRole = "organizer" | "honoree" | "contributor" | "visitor";

function accessFor(
  occasion: { organizerId: string; honoreeId: string | null },
  viewerId: string | null,
) {
  const isOrganizer = Boolean(viewerId && viewerId === occasion.organizerId);
  const isHonoree = Boolean(viewerId && viewerId === occasion.honoreeId);
  let role: ViewerRole = "visitor";
  if (!viewerId) role = "visitor";
  else if (isHonoree) role = "honoree";
  else if (isOrganizer) role = "organizer";
  else role = "contributor";
  return { role, isOrganizer, isHonoree };
}

export function privacyCopy(privacy: PotPrivacy, honoreeName: string) {
  if (privacy === "ANONYMOUS") {
    return {
      tone: "anonymous" as const,
      title: "Anonymous pot",
      body: "Open to anyone with this link. People can chip in any amount they like. The receiver and the organizer cannot see who paid, or how much each person paid.",
      organizerLine: "You are organizing this. Individual payments stay hidden from you.",
      gifterLine: "Your name and amount stay hidden from the receiver, the organizer, and everyone else.",
    };
  }
  return {
    tone: "named" as const,
    title: "Visible to the receiver",
    body: `${honoreeName} can see who chipped in and how much. Organizers and other gifters only see the pot total — never a name or an amount.`,
    organizerLine: "You can see the total and settle the pot. You cannot see who paid what.",
    gifterLine: "Only the receiver sees your name and amount. Other gifters do not.",
  };
}

export async function ensureContributor(occasionId: string, userId: string, organizerId: string, honoreeId: string | null) {
  if (userId === organizerId || userId === honoreeId) return;
  await prisma.occasionMember.upsert({
    where: { occasionId_userId: { occasionId, userId } },
    update: {},
    create: { occasionId, userId, role: "CONTRIBUTOR" },
  });
}

export async function getOccasionView(code: string, viewer: PublicUser | null) {
  const occasion = await prisma.occasion.findUnique({
    where: { code },
    include: {
      organizer: person,
      honoree: person,
      items: {
        where: { status: { not: "REMOVED" } },
        orderBy: { createdAt: "asc" },
        include: {
          claims: {
            where: { status: "active" },
            include: { claimer: person },
          },
        },
      },
      contributions: {
        where: { status: "paid" },
        orderBy: { createdAt: "desc" },
        include: {
          contributor: person,
          item: { select: { id: true, title: true } },
        },
      },
    },
  });
  if (!occasion) return null;

  if (viewer) {
    await ensureContributor(occasion.id, viewer.id, occasion.organizerId, occasion.honoreeId);
  }

  const access = accessFor(occasion, viewer?.id ?? null);
  const role = access.role;
  const paid = occasion.contributions;
  const totalPaise = paid.reduce((sum, row) => sum + row.amountPaise, 0);
  const seeBreakdown = role === "honoree" && occasion.potPrivacy === "NAMED";

  const items = occasion.items.map((item) => {
    const claim = item.claims[0] ?? null;
    const selected = item.status === "CLAIMED" || item.status === "PURCHASED";
    const fundedPaise = paid.filter((row) => row.itemId === item.id).reduce((sum, row) => sum + row.amountPaise, 0);
    return {
      id: item.id,
      title: item.title,
      url: item.url,
      note: item.note,
      amountPaise: item.amountPaise,
      priceBand: item.priceBand,
      kind: item.kind,
      priority: item.priority,
      status: selected ? "SELECTED" : item.status,
      youSelected: Boolean(viewer && claim?.claimerId === viewer.id),
      claimer:
        role === "honoree" && claim
          ? { displayName: claim.claimer.displayName, handle: claim.claimer.handle }
          : null,
      fundedPaise,
      withinPot: item.kind !== "GOAL" && item.status === "OPEN" && item.amountPaise > 0 && item.amountPaise <= totalPaise,
    };
  });

  const myContributions = viewer
    ? paid
        .filter((row) => row.contributorId === viewer.id)
        .map((row) => ({
          id: row.id,
          amountPaise: row.amountPaise,
          note: row.note,
          itemTitle: row.item?.title ?? null,
          createdAt: row.createdAt.toISOString(),
        }))
    : [];

  const breakdown = seeBreakdown
    ? paid.map((row) => ({
        id: row.id,
        amountPaise: row.amountPaise,
        note: row.note,
        itemTitle: row.item?.title ?? null,
        createdAt: row.createdAt.toISOString(),
        contributor: {
          displayName: row.contributor.displayName,
          handle: row.contributor.handle,
        },
      }))
    : null;

  return {
    role,
    isOrganizer: access.isOrganizer,
    isHonoree: access.isHonoree,
    privacy: privacyCopy(occasion.potPrivacy, occasion.honoreeName),
    occasion: {
      id: occasion.id,
      code: occasion.code,
      title: occasion.title,
      occasionType: occasion.occasionType,
      setting: occasion.setting,
      note: occasion.note,
      eventAt: occasion.eventAt ? occasion.eventAt.toISOString().slice(0, 10) : null,
      honoreeName: occasion.honoreeName,
      honoree: occasion.honoree,
      organizer: { displayName: occasion.organizer.displayName, handle: occasion.organizer.handle },
      status: occasion.status,
      potPrivacy: occasion.potPrivacy,
      suggestedPaise: occasion.suggestedPaise,
      targetPaise: occasion.targetPaise,
      settlementNote: occasion.settlementNote,
    },
    pot: {
      totalPaise,
      chipInCount: paid.length,
    },
    items,
    breakdown,
    myContributions,
  };
}

export async function listOccasionsFor(userId: string) {
  const rows = await prisma.occasionMember.findMany({
    where: { userId },
    include: {
      occasion: {
        include: {
          contributions: { where: { status: "paid" }, select: { amountPaise: true } },
        },
      },
    },
    orderBy: { occasion: { eventAt: "asc" } },
  });
  return rows.map((row) => ({
    code: row.occasion.code,
    title: row.occasion.title,
    honoreeName: row.occasion.honoreeName,
    occasionType: row.occasion.occasionType,
    setting: row.occasion.setting,
    eventAt: row.occasion.eventAt ? row.occasion.eventAt.toISOString().slice(0, 10) : null,
    potPrivacy: row.occasion.potPrivacy,
    status: row.occasion.status,
    role: row.occasion.honoreeId === userId ? "HONOREE" : row.role,
    totalPaise: row.occasion.contributions.reduce((sum, item) => sum + item.amountPaise, 0),
  }));
}

export async function createOccasion(input: {
  organizerId: string;
  title: string;
  occasionType: OccasionType;
  setting: OccasionSetting;
  note: string;
  eventAt: string | null;
  honoreeName: string;
  potPrivacy: PotPrivacy;
  suggestedPaise: number[];
  targetPaise: number | null;
  selfHonoree: boolean;
}) {
  const base = slugify(input.title);
  let code = base;
  for (let i = 0; i < 5; i += 1) {
    const exists = await prisma.occasion.findUnique({ where: { code } });
    if (!exists) break;
    code = `${base}-${shortId()}`;
  }

  const occasion = await prisma.occasion.create({
    data: {
      code,
      title: input.title.trim(),
      occasionType: input.occasionType,
      setting: input.setting,
      note: input.note.trim(),
      eventAt: input.eventAt ? new Date(input.eventAt) : null,
      organizerId: input.organizerId,
      honoreeId: input.selfHonoree ? input.organizerId : null,
      honoreeName: input.honoreeName.trim(),
      potPrivacy: input.potPrivacy,
      suggestedPaise: input.suggestedPaise,
      targetPaise: input.targetPaise,
      members: {
        create: [{ userId: input.organizerId, role: input.selfHonoree ? "HONOREE" : "ORGANIZER" }],
      },
    },
  });

  return occasion;
}

export async function addItem(input: {
  occasionId: string;
  ownerId: string;
  title: string;
  url: string;
  note: string;
  amountPaise: number;
  kind: ItemKind;
  priority: ItemPriority;
}) {
  return prisma.wishlistItem.create({
    data: {
      occasionId: input.occasionId,
      ownerId: input.ownerId,
      title: input.title.trim(),
      url: input.url.trim(),
      note: input.note.trim(),
      amountPaise: input.amountPaise,
      kind: input.kind,
      priority: input.priority,
      priceBand: bandForAmount(input.amountPaise, input.kind),
    },
  });
}

export async function claimItem(itemId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const item = await tx.wishlistItem.findUnique({ where: { id: itemId } });
    if (!item || item.status === "REMOVED") {
      throw new Error("That gift is no longer on the list.");
    }
    if (item.kind !== "EXCLUSIVE") {
      throw new Error("Group gifts are funded by the pot, not claimed by one person.");
    }
    if (item.status !== "OPEN") {
      throw new Error("Someone has already selected this gift.");
    }
    const active = await tx.claim.findFirst({ where: { itemId, status: "active" } });
    if (active) {
      throw new Error("Someone has already selected this gift.");
    }
    await tx.claim.create({ data: { itemId, claimerId: userId, status: "active" } });
    await tx.wishlistItem.update({ where: { id: itemId }, data: { status: "CLAIMED" } });
  });
}

export async function releaseItem(itemId: string, userId: string, asOrganizer: boolean) {
  const claim = await prisma.claim.findFirst({ where: { itemId, status: "active" } });
  if (!claim) throw new Error("This gift is not selected.");
  if (!asOrganizer && claim.claimerId !== userId) {
    throw new Error("Only the person who selected this can put it back.");
  }
  await prisma.$transaction([
    prisma.claim.update({ where: { id: claim.id }, data: { status: "released" } }),
    prisma.wishlistItem.update({ where: { id: itemId }, data: { status: "OPEN" } }),
  ]);
}

export async function markPaid(contributionId: string, paymentId?: string) {
  const existing = await prisma.contribution.findUnique({ where: { id: contributionId } });
  if (!existing) throw new Error("Contribution not found.");
  if (existing.status === "paid") return existing;
  return prisma.$transaction(async (tx) => {
    const updated = await tx.contribution.update({
      where: { id: contributionId },
      data: { status: "paid", providerPaymentId: paymentId ?? existing.providerPaymentId },
    });
    await tx.ledgerEntry.create({
      data: {
        occasionId: updated.occasionId,
        contributionId: updated.id,
        entryType: "credit",
        amountPaise: updated.amountPaise,
        note: "Chip-in captured",
      },
    });
    return updated;
  });
}
