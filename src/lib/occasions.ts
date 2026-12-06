import { randomBytes } from "node:crypto";
import type { ItemKind, ItemPriority, OccasionSetting, OccasionType, PotPrivacy } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bandForAmount, hidesClaimer } from "@/lib/money";
import { slugify, type PublicUser } from "@/lib/auth";
import { LIST_CAP, OCCASION_ITEM_CAP } from "@/lib/limits";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { publicImageUrl } from "@/lib/item-image";
import { cleanText, hashToken, requireSafeHttpUrl, safeEqual, safeHttpUrl } from "@/lib/security";

const person = { select: { id: true, handle: true, displayName: true } };

export type ViewerRole = "organizer" | "honoree" | "contributor" | "visitor";

function accessFor(
  occasion: { organizerId: string; honoreeId: string | null },
  viewerId: string | null,
  isMember: boolean,
) {
  const isOrganizer = Boolean(viewerId && viewerId === occasion.organizerId);
  const isHonoree = Boolean(viewerId && viewerId === occasion.honoreeId);
  let role: ViewerRole = "visitor";
  if (isHonoree) role = "honoree";
  else if (isOrganizer) role = "organizer";
  else if (viewerId && isMember) role = "contributor";
  return { role, isOrganizer, isHonoree };
}

function inviteMatches(storedHash: string | null, token: string | null | undefined) {
  if (!storedHash || !token) return false;
  return safeEqual(storedHash, hashToken(token));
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
      organizerLine: "You can see the total and close the list. You cannot see who paid what.",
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

export function publicCode(title: string) {
  const slug = slugify(title).slice(0, 32);
  const secret = randomBytes(9).toString("base64url");
  return `${slug}-${secret}`;
}

export async function getOccasionView(code: string, viewer: PublicUser | null, claimToken?: string | null) {
  const occasion = await prisma.occasion.findUnique({
    where: { code },
    include: {
      organizer: person,
      honoree: person,
      linkedUser: { select: { handle: true, displayName: true, city: true, avatarType: true, likes: true, listed: true } },
      items: {
        where: { status: { not: "REMOVED" } },
        orderBy: { createdAt: "asc" },
        include: {
          claims: {
            where: { status: "active" },
            orderBy: { createdAt: "asc" },
            take: 1,
            include: { claimer: person },
          },
        },
      },
    },
  });
  if (!occasion) return null;

  const member = viewer
    ? await prisma.occasionMember.findUnique({
        where: { occasionId_userId: { occasionId: occasion.id, userId: viewer.id } },
        select: { role: true },
      })
    : null;

  const access = accessFor(occasion, viewer?.id ?? null, Boolean(member));
  const role = access.role;
  const seeBreakdown = role === "honoree" && occasion.potPrivacy === "NAMED";
  const revealGivers = access.isOrganizer && !access.isHonoree && !hidesClaimer(occasion.occasionType);

  const [totals, funded] = await Promise.all([
    prisma.contribution.aggregate({
      where: { occasionId: occasion.id, status: "paid" },
      _sum: { amountPaise: true },
      _count: true,
    }),
    prisma.contribution.groupBy({
      by: ["itemId"],
      where: { occasionId: occasion.id, status: "paid", itemId: { not: null } },
      _sum: { amountPaise: true },
    }),
  ]);
  const totalPaise = totals._sum.amountPaise ?? 0;
  const chipInCount = totals._count;
  const fundedByItem = new Map(funded.map((row) => [row.itemId, row._sum.amountPaise ?? 0]));

  const paidRows =
    seeBreakdown || viewer
      ? await prisma.contribution.findMany({
          where: {
            occasionId: occasion.id,
            status: "paid",
            ...(seeBreakdown || !viewer ? {} : { contributorId: viewer.id }),
          },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            amountPaise: true,
            note: true,
            createdAt: true,
            contributorId: true,
            item: { select: { title: true } },
            contributor: person,
          },
        })
      : [];

  const items = occasion.items.map((item) => {
    const claim = item.claims[0] ?? null;
    const selected = item.status === "CLAIMED" || item.status === "PURCHASED";
    const fundedPaise = fundedByItem.get(item.id) ?? 0;
    return {
      id: item.id,
      title: item.title,
      url: safeHttpUrl(item.url),
      imageUrl: publicImageUrl(item),
      merchant: item.merchant,
      note: item.note,
      amountPaise: item.amountPaise,
      priceBand: item.priceBand,
      kind: item.kind,
      priority: item.priority,
      status: selected ? "SELECTED" : item.status,
      youSelected: Boolean(viewer && claim?.claimerId === viewer.id),
      claimer:
        revealGivers && claim
          ? { displayName: claim.claimer.displayName, handle: claim.claimer.handle }
          : null,
      fundedPaise,
      withinPot: item.kind !== "GOAL" && item.status === "OPEN" && item.amountPaise > 0 && item.amountPaise <= totalPaise,
    };
  });

  const myContributions = viewer
    ? paidRows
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
    ? paidRows.map((row) => ({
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

  const emailMatches = Boolean(
    viewer?.emailVerified && occasion.honoreeEmail && viewer.email.toLowerCase() === occasion.honoreeEmail,
  );
  const tokenMatches = inviteMatches(occasion.honoreeInviteHash, claimToken);
  const profileMatches = Boolean(viewer && occasion.linkedUserId && viewer.id === occasion.linkedUserId);
  const canClaimHonoree = Boolean(
    viewer && !access.isOrganizer && !occasion.honoreeId && (emailMatches || tokenMatches || profileMatches),
  );

  return {
    role,
    isOrganizer: access.isOrganizer,
    isHonoree: access.isHonoree,
    canClaimHonoree,
    claimLinkOpen: Boolean(!occasion.honoreeId && tokenMatches),
    invitePending: access.isOrganizer && !occasion.honoreeId,
    selfList: access.isOrganizer && access.isHonoree,
    receiverClaimToken: tokenMatches ? claimToken ?? null : null,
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
      linkedProfile:
        occasion.linkedUser?.listed
          ? {
              handle: occasion.linkedUser.handle,
              displayName: occasion.linkedUser.displayName,
              city: occasion.linkedUser.city,
              hasAvatar: Boolean(occasion.linkedUser.avatarType),
              likes: occasion.linkedUser.likes,
            }
          : null,
      organizer: { displayName: occasion.organizer.displayName, handle: occasion.organizer.handle },
      status: occasion.status,
      potPrivacy: occasion.potPrivacy,
      suggestedPaise: occasion.suggestedPaise,
      targetPaise: occasion.targetPaise,
      settlementNote: occasion.settlementNote,
    },
    pot: {
      totalPaise,
      chipInCount,
    },
    items,
    breakdown,
    myContributions,
  };
}

export async function listOccasionsFor(userId: string) {
  const rows = await prisma.occasionMember.findMany({
    where: { userId },
    orderBy: { occasion: { eventAt: "asc" } },
    select: {
      role: true,
      occasion: {
        select: {
          id: true,
          code: true,
          title: true,
          honoreeName: true,
          occasionType: true,
          setting: true,
          eventAt: true,
          potPrivacy: true,
          status: true,
          honoreeId: true,
        },
      },
    },
  });
  if (rows.length === 0) return [];
  const sums = await prisma.contribution.groupBy({
    by: ["occasionId"],
    where: { occasionId: { in: rows.map((row) => row.occasion.id) }, status: "paid" },
    _sum: { amountPaise: true },
  });
  const totalById = new Map(sums.map((row) => [row.occasionId, row._sum.amountPaise ?? 0]));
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
    totalPaise: totalById.get(row.occasion.id) ?? 0,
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
  honoreeEmail: string | null;
  linkedHandle?: string | null;
}) {
  const owned = await prisma.occasion.count({ where: { organizerId: input.organizerId } });
  if (owned >= LIST_CAP) {
    throw new ValidationError(`You can organize ${LIST_CAP} lists. That is the limit for one account.`);
  }

  let code = publicCode(input.title);
  for (let i = 0; i < 4; i += 1) {
    const exists = await prisma.occasion.findUnique({ where: { code }, select: { id: true } });
    if (!exists) break;
    code = publicCode(input.title);
  }

  let selfHonoree = input.selfHonoree;
  let email = selfHonoree ? null : input.honoreeEmail?.trim().toLowerCase() || null;
  let honoreeName = input.honoreeName;
  let linkedUserId: string | null = null;
  const handle = input.linkedHandle?.trim().toLowerCase();
  if (handle && !selfHonoree) {
    const linked = await prisma.user.findUnique({
      where: { handle },
      select: { id: true, email: true, displayName: true },
    });
    if (!linked) throw new NotFoundError("No one on Uphaar uses that name. Add their email instead.");
    if (linked.id === input.organizerId) {
      selfHonoree = true;
      email = null;
      honoreeName = linked.displayName;
    } else {
      linkedUserId = linked.id;
      email = linked.email;
      honoreeName = linked.displayName;
    }
  }
  const groupList = input.occasionType === "SECRET_SANTA" || input.occasionType === "KITTY" || input.occasionType === "FUND" || input.occasionType === "TRIP_RETURN";
  if (!selfHonoree && !email && !groupList) {
    throw new ValidationError("Add the receiver’s email, or pick their Uphaar page, so only they can claim the list.");
  }
  const receiverClaimToken = email ? randomBytes(32).toString("base64url") : null;

  const occasion = await prisma.occasion.create({
    data: {
      code,
      title: cleanText(input.title, 80),
      occasionType: input.occasionType,
      setting: input.setting,
      note: cleanText(input.note, 400),
      eventAt: input.eventAt ? new Date(input.eventAt) : null,
      organizerId: input.organizerId,
      honoreeId: selfHonoree ? input.organizerId : null,
      honoreeName: cleanText(honoreeName, 60),
      linkedUserId,
      honoreeEmail: email,
      honoreeInviteHash: receiverClaimToken ? hashToken(receiverClaimToken) : null,
      potPrivacy: input.potPrivacy,
      suggestedPaise: input.suggestedPaise,
      targetPaise: input.targetPaise,
      members: {
        create: [{ userId: input.organizerId, role: selfHonoree ? "HONOREE" : "ORGANIZER" }],
      },
    },
  });

  return { occasion, receiverClaimToken };
}

export async function addItem(input: {
  occasionId: string;
  ownerId: string;
  title: string;
  url: string;
  imageUrl: string;
  merchant: string;
  note: string;
  amountPaise: number;
  kind: ItemKind;
  priority: ItemPriority;
}) {
  const existing = await prisma.wishlistItem.count({
    where: { occasionId: input.occasionId, status: { not: "REMOVED" } },
  });
  if (existing >= OCCASION_ITEM_CAP) {
    throw new ValidationError(`A list holds ${OCCASION_ITEM_CAP} gifts. Remove one to add another.`);
  }
  return prisma.wishlistItem.create({
    data: {
      occasionId: input.occasionId,
      ownerId: input.ownerId,
      title: cleanText(input.title, 80),
      url: requireSafeHttpUrl(input.url),
      imageUrl: input.imageUrl,
      merchant: cleanText(input.merchant, 80),
      note: cleanText(input.note, 240),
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
      throw new NotFoundError("That gift is no longer on the list.");
    }
    if (item.occasionId) {
      const occasion = await tx.occasion.findUnique({ where: { id: item.occasionId }, select: { honoreeId: true, status: true } });
      if (occasion?.status === "SETTLED") throw new ValidationError("This occasion is already wrapped up.");
      if (occasion?.honoreeId === userId) throw new AuthorizationError("The receiver does not select their own gift.");
    } else if (item.ownerId === userId) {
      throw new AuthorizationError("This wish is yours. Friends are the ones who pick it up.");
    }
    if (item.kind !== "EXCLUSIVE") {
      throw new ValidationError("Group gifts are funded by the pot, not claimed by one person.");
    }
    if (item.status !== "OPEN") {
      throw new ConflictError("Someone has already selected this gift.");
    }
    const active = await tx.claim.findFirst({ where: { itemId, status: "active" } });
    if (active) {
      throw new ConflictError("Someone has already selected this gift.");
    }
    await tx.claim.create({ data: { itemId, claimerId: userId, status: "active" } });
    await tx.wishlistItem.update({ where: { id: itemId }, data: { status: "CLAIMED" } });
    if (item.occasionId) {
      const occasion = await tx.occasion.findUnique({
        where: { id: item.occasionId },
        select: { organizerId: true, honoreeId: true },
      });
      if (occasion && userId !== occasion.organizerId && userId !== occasion.honoreeId) {
        await tx.occasionMember.upsert({
          where: { occasionId_userId: { occasionId: item.occasionId, userId } },
          update: {},
          create: { occasionId: item.occasionId, userId, role: "CONTRIBUTOR" },
        });
      }
    }
  });
}

export async function releaseItem(itemId: string, userId: string, asOrganizer: boolean) {
  const claim = await prisma.claim.findFirst({ where: { itemId, status: "active" } });
  if (!claim) throw new NotFoundError("This gift is not selected.");
  if (!asOrganizer && claim.claimerId !== userId) {
    throw new AuthorizationError("Only the person who selected this can put it back.");
  }
  await prisma.$transaction([
    prisma.claim.update({ where: { id: claim.id }, data: { status: "released" } }),
    prisma.wishlistItem.update({ where: { id: itemId }, data: { status: "OPEN" } }),
  ]);
}

export async function markPaid(contributionId: string, paymentId: string) {
  if (!paymentId) throw new ValidationError("A payment id is required.");
  return prisma.$transaction(async (tx) => {
    const existing = await tx.contribution.findUnique({ where: { id: contributionId } });
    if (!existing) throw new NotFoundError("Contribution not found.");
    if (existing.status === "paid") return existing;
    if (existing.status !== "pending") throw new ConflictError("This payment cannot be completed.");
    if (existing.provider !== "razorpay") throw new ValidationError("This payment has to finish in Razorpay.");

    const updated = await tx.contribution.updateMany({
      where: { id: contributionId, status: "pending" },
      data: { status: "paid", providerPaymentId: paymentId },
    });
    if (updated.count !== 1) {
      const again = await tx.contribution.findUnique({ where: { id: contributionId } });
      if (again?.status === "paid") return again;
      throw new ConflictError("This payment cannot be completed.");
    }
    await tx.ledgerEntry.create({
      data: {
        occasionId: existing.occasionId,
        contributionId: existing.id,
        entryType: "credit",
        amountPaise: existing.amountPaise,
        note: "Chip-in captured",
      },
    });
    const occasion = await tx.occasion.findUnique({
      where: { id: existing.occasionId },
      select: { organizerId: true, honoreeId: true },
    });
    if (occasion && existing.contributorId !== occasion.organizerId && existing.contributorId !== occasion.honoreeId) {
      await tx.occasionMember.upsert({
        where: { occasionId_userId: { occasionId: existing.occasionId, userId: existing.contributorId } },
        update: {},
        create: { occasionId: existing.occasionId, userId: existing.contributorId, role: "CONTRIBUTOR" },
      });
    }
    return tx.contribution.findUnique({ where: { id: contributionId } });
  });
}

export async function refreshReceiverInvite(code: string, organizerId: string) {
  const occasion = await prisma.occasion.findUnique({ where: { code } });
  if (!occasion) throw new NotFoundError("That list does not exist.");
  if (occasion.organizerId !== organizerId) throw new AuthorizationError("Only the organizer can make a new private link.");
  if (occasion.honoreeId) throw new ConflictError("The receiver has already joined. They sign in to see the list.");
  const receiverClaimToken = randomBytes(32).toString("base64url");
  await prisma.occasion.update({
    where: { id: occasion.id },
    data: { honoreeInviteHash: hashToken(receiverClaimToken) },
  });
  return receiverClaimToken;
}

export async function claimHonoree(code: string, user: PublicUser, token?: string | null) {
  const occasion = await prisma.occasion.findUnique({ where: { code } });
  if (!occasion) throw new NotFoundError("That occasion link does not exist.");
  if (occasion.honoreeId && occasion.honoreeId !== user.id) {
    throw new ConflictError(`${occasion.honoreeName} is already the receiver.`);
  }
  if (occasion.honoreeId === user.id) return;

  const emailMatches = Boolean(user.emailVerified && occasion.honoreeEmail && occasion.honoreeEmail === user.email.toLowerCase());
  const tokenMatches = inviteMatches(occasion.honoreeInviteHash, token);
  const profileMatches = occasion.linkedUserId === user.id;
  if (occasion.organizerId === user.id) {
    throw new AuthorizationError("You organized this list. Send the private link to the receiver, or start the list as your own.");
  }
  if (!emailMatches && !tokenMatches && !profileMatches) {
    throw new AuthorizationError("This page needs the private receiver link from the organizer.");
  }

  await prisma.$transaction(async (tx) => {
    const updated = await tx.occasion.updateMany({
      where: { id: occasion.id, honoreeId: null },
      data: { honoreeId: user.id, honoreeInviteHash: null },
    });
    if (updated.count !== 1) {
      throw new ConflictError(`${occasion.honoreeName} is already the receiver.`);
    }
    await tx.occasionMember.upsert({
      where: { occasionId_userId: { occasionId: occasion.id, userId: user.id } },
      update: { role: user.id === occasion.organizerId ? "ORGANIZER" : "HONOREE" },
      create: { occasionId: occasion.id, userId: user.id, role: "HONOREE" },
    });
  });
}
