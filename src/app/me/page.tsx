import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { ProfileEditor } from "@/components/profile-editor";
import { formatInr } from "@/lib/money";

export default async function MePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/me");
  const wishes = await prisma.wishlistItem.findMany({
    where: { ownerId: viewer.id, occasionId: null, status: { not: "REMOVED" } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main>
      <ProfileEditor user={viewer} />
      <ul className="mx-auto max-w-3xl px-5 pb-16">
        {wishes.map((wish) => (
          <li key={wish.id} className="flex justify-between border-b border-border py-3 text-sm">
            <span>{wish.title}{wish.status === "CLAIMED" ? " · Selected" : ""}</span>
            <span>{formatInr(wish.amountPaise)}</span>
          </li>
        ))}
        {wishes.length === 0 && <li className="text-sm text-muted-foreground">No standing wishes yet.</li>}
      </ul>
    </main>
  );
}
