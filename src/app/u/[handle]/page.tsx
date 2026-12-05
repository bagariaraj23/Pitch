import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/auth";
import { formatInr } from "@/lib/money";

export default async function ProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const viewer = await getViewer();
  const user = await prisma.user.findUnique({
    where: { handle },
    include: {
      items: {
        where: { occasionId: null, status: { not: "REMOVED" } },
        include: { claims: { where: { status: "active" }, include: { claimer: { select: { displayName: true, id: true } } } } },
      },
    },
  });
  if (!user) notFound();
  const isSelf = viewer?.id === user.id;

  return (
    <main className="mx-auto max-w-2xl px-5 pb-20">
      <p className="kicker">{user.city || "Somewhere"}</p>
      <h1 className="mt-2 text-6xl">{user.displayName}</h1>
      {user.bio && <p className="mt-3 max-w-md text-lg">{user.bio}</p>}
      <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className="kicker">Likes</dt><dd className="mt-1">{user.likes || "—"}</dd></div>
        <div><dt className="kicker">Skip</dt><dd className="mt-1">{user.dislikes || "—"}</dd></div>
        {user.sizes && <div><dt className="kicker">Sizes</dt><dd className="mt-1">{user.sizes}</dd></div>}
      </dl>
      <h2 className="mt-10 text-3xl">Wishes</h2>
      <ul>
        {user.items.map((item) => {
          const claim = item.claims[0];
          const selected = item.status === "CLAIMED";
          return (
            <li key={item.id} className="gift">
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-muted-foreground">{formatInr(item.amountPaise)}</p>
                {selected && (
                  <p className="selected-mark">
                    {claim?.claimerId === viewer?.id
                      ? "You selected this"
                      : isSelf && claim
                        ? `Selected by ${claim.claimer.displayName}`
                        : "Selected"}
                  </p>
                )}
              </div>
            </li>
          );
        })}
        {user.items.length === 0 && <li className="py-4 text-sm text-muted-foreground">Nothing listed yet.</li>}
      </ul>
      {isSelf && (
        <Link href="/me" className="mt-6 inline-flex text-sm underline underline-offset-4">Edit this page</Link>
      )}
    </main>
  );
}
