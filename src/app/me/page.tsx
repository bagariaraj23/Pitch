import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { ProfileEditor } from "@/components/profile-editor";
import { publicImageUrl } from "@/lib/item-image";
import { safeHttpUrl } from "@/lib/security";

export default async function MePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/me");
  const account = await prisma.user.findUnique({ where: { id: viewer.id }, select: { googleSub: true } });
  const wishes = await prisma.wishlistItem.findMany({
    where: { ownerId: viewer.id, occasionId: null, status: { not: "REMOVED" } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main>
      <ProfileEditor
        user={{ ...viewer, googleLinked: Boolean(account?.googleSub) }}
        wishes={wishes.map((wish) => ({
          id: wish.id,
          title: wish.title,
          url: safeHttpUrl(wish.url) ?? "",
          imageUrl: publicImageUrl(wish),
          merchant: wish.merchant,
          note: wish.note,
          amountPaise: wish.amountPaise,
          status: wish.status,
        }))}
      />
    </main>
  );
}
