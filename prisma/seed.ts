import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export async function seed() {
  const passwordHash = await bcrypt.hash("pitchdemo", 12);

  const people = [
    {
      email: "ananya@pitch.app",
      handle: "ananya",
      displayName: "Ananya Iyer",
      city: "Bengaluru",
      bio: "Plans the goodbye lunch and the gift.",
      likes: "Filter coffee, linen, long walks",
      dislikes: "Scented candles",
    },
    {
      email: "raghav@pitch.app",
      handle: "raghav",
      displayName: "Raghav Menon",
      city: "Bengaluru",
      bio: "Leaving the studio. Please, no more mugs.",
      likes: "Cricket, vinyl, black coffee, linen shirts",
      dislikes: "Mugs, socks, slogan tees",
      sizes: "Shirt M, shoes 9",
    },
    {
      email: "priya@pitch.app",
      handle: "priya",
      displayName: "Priya Shah",
      city: "Mumbai",
      bio: "Will get the thing nobody else thought of.",
      likes: "Film cameras, trains",
      dislikes: "Gift cards with no note",
    },
    {
      email: "kabir@pitch.app",
      handle: "kabir",
      displayName: "Kabir Das",
      city: "Pune",
      bio: "Chips in early.",
      likes: "Street food",
      dislikes: "Group chats that never decide",
    },
    {
      email: "aanya@pitch.app",
      handle: "aanya",
      displayName: "Aanya Kapoor",
      city: "Delhi",
      bio: "Saving for a month in Thailand.",
      likes: "Night markets, trains, film photos",
      dislikes: "Surprise parties",
    },
  ];

  for (const person of people) {
    await prisma.user.upsert({
      where: { email: person.email },
      update: {},
      create: { ...person, passwordHash, sizes: person.sizes ?? "" },
    });
  }

  const [ananya, raghav, priya, kabir, aanya] = await Promise.all(
    people.map((person) => prisma.user.findUniqueOrThrow({ where: { email: person.email } })),
  );

  await prisma.wishlistItem.deleteMany({ where: { ownerId: raghav.id, occasionId: null } });
  await prisma.wishlistItem.createMany({
    data: [
      {
        ownerId: raghav.id,
        title: "A pressed linen shirt",
        amountPaise: 180000,
        priceBand: "BAND_500_2K",
        kind: "EXCLUSIVE",
        note: "White or indigo. Not a logo.",
      },
      {
        ownerId: raghav.id,
        title: "Paperback of a cricket tour diary",
        amountPaise: 45000,
        priceBand: "UNDER_500",
        kind: "EXCLUSIVE",
      },
    ],
  });

  const farewell = await prisma.occasion.upsert({
    where: { code: "raghav-farewell" },
    update: {},
    create: {
      code: "raghav-farewell",
      title: "Raghav's farewell",
      occasionType: "FAREWELL",
      setting: "OFFICE",
      note: "Last Friday at the studio. Something he will actually use.",
      eventAt: new Date("2026-12-18"),
      organizerId: ananya.id,
      honoreeId: raghav.id,
      honoreeName: "Raghav",
      potPrivacy: "NAMED",
      suggestedPaise: [20000, 50000, 100000],
      targetPaise: 800000,
      members: {
        create: [
          { userId: ananya.id, role: "ORGANIZER" },
          { userId: raghav.id, role: "HONOREE" },
          { userId: priya.id, role: "CONTRIBUTOR" },
          { userId: kabir.id, role: "CONTRIBUTOR" },
        ],
      },
    },
  });

  const existingItems = await prisma.wishlistItem.count({ where: { occasionId: farewell.id } });
  if (existingItems === 0) {
    const notebook = await prisma.wishlistItem.create({
      data: {
        occasionId: farewell.id,
        ownerId: raghav.id,
        title: "A plain notebook he will fill",
        amountPaise: 45000,
        priceBand: "UNDER_500",
        kind: "EXCLUSIVE",
        priority: "NICE",
        note: "No quotes on the cover.",
      },
    });
    const shirt = await prisma.wishlistItem.create({
      data: {
        occasionId: farewell.id,
        ownerId: raghav.id,
        title: "Indigo linen shirt",
        amountPaise: 180000,
        priceBand: "BAND_500_2K",
        kind: "EXCLUSIVE",
        priority: "MUST",
        url: "https://www.flipkart.com",
      },
    });
    await prisma.wishlistItem.create({
      data: {
        occasionId: farewell.id,
        ownerId: raghav.id,
        title: "A small speaker for the new desk",
        amountPaise: 450000,
        priceBand: "BAND_2K_5K",
        kind: "EXCLUSIVE",
        priority: "NICE",
      },
    });
    await prisma.wishlistItem.create({
      data: {
        occasionId: farewell.id,
        ownerId: raghav.id,
        title: "Dinner for the team, on us",
        amountPaise: 600000,
        priceBand: "GOAL",
        kind: "GOAL",
        note: "Whatever is left in the pot can go here.",
      },
    });

    await prisma.claim.create({
      data: { itemId: shirt.id, claimerId: priya.id, status: "active" },
    });
    await prisma.wishlistItem.update({ where: { id: shirt.id }, data: { status: "CLAIMED" } });

    await prisma.contribution.createMany({
      data: [
        {
          occasionId: farewell.id,
          contributorId: kabir.id,
          amountPaise: 50000,
          note: "For the dinner.",
          provider: "mock",
          status: "paid",
          providerPaymentId: "seed-kabir",
        },
        {
          occasionId: farewell.id,
          contributorId: ananya.id,
          amountPaise: 100000,
          provider: "mock",
          status: "paid",
          providerPaymentId: "seed-ananya",
        },
      ],
    });
    void notebook;
  }

  const thailand = await prisma.occasion.upsert({
    where: { code: "aanya-thailand" },
    update: {},
    create: {
      code: "aanya-thailand",
      title: "Pitch in for Thailand",
      occasionType: "OTHER",
      setting: "PERSONAL",
      note: "A month of trains and night markets. Chip in whatever you can.",
      eventAt: new Date("2027-02-02"),
      organizerId: kabir.id,
      honoreeId: aanya.id,
      honoreeName: "Aanya",
      potPrivacy: "ANONYMOUS",
      suggestedPaise: [50000, 100000, 250000],
      targetPaise: 8000000,
      members: {
        create: [
          { userId: kabir.id, role: "ORGANIZER" },
          { userId: aanya.id, role: "HONOREE" },
          { userId: priya.id, role: "CONTRIBUTOR" },
        ],
      },
    },
  });

  const thailandItems = await prisma.wishlistItem.count({ where: { occasionId: thailand.id } });
  if (thailandItems === 0) {
    await prisma.wishlistItem.create({
      data: {
        occasionId: thailand.id,
        ownerId: aanya.id,
        title: "Pitch in for the Thailand trip",
        amountPaise: 8000000,
        priceBand: "GOAL",
        kind: "GOAL",
        priority: "MUST",
        note: "Flights and a month of trains.",
      },
    });
    const camera = await prisma.wishlistItem.create({
      data: {
        occasionId: thailand.id,
        ownerId: aanya.id,
        title: "A roll of film and a spare battery",
        amountPaise: 90000,
        priceBand: "UNDER_500",
        kind: "EXCLUSIVE",
      },
    });
    await prisma.claim.create({
      data: { itemId: camera.id, claimerId: priya.id, status: "active" },
    });
    await prisma.wishlistItem.update({ where: { id: camera.id }, data: { status: "CLAIMED" } });
    await prisma.contribution.createMany({
      data: [
        {
          occasionId: thailand.id,
          contributorId: priya.id,
          amountPaise: 250000,
          provider: "mock",
          status: "paid",
          providerPaymentId: "seed-priya-thai",
        },
        {
          occasionId: thailand.id,
          contributorId: kabir.id,
          amountPaise: 100000,
          provider: "mock",
          status: "paid",
          providerPaymentId: "seed-kabir-thai",
        },
      ],
    });
  }
}

const isCli = process.argv[1]?.includes("seed");
if (isCli) {
  seed()
    .then(() => prisma.$disconnect())
    .catch(async (error) => {
      console.error(error);
      await prisma.$disconnect();
      process.exit(1);
    });
}
