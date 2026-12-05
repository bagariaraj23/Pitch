import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { listOccasionsFor } from "@/lib/occasions";
import { formatInr, labelOf, OCCASION_TYPES } from "@/lib/money";

export default async function YoursPage() {
  const viewer = await getViewer();
  const occasions = viewer ? await listOccasionsFor(viewer.id) : [];

  return (
    <main className="mx-auto max-w-3xl px-5 pb-20">
      <p className="kicker">Yours</p>
      <h1 className="mt-2 text-5xl">{viewer ? `Hello, ${viewer.displayName.split(" ")[0]}` : "Your occasions"}</h1>
      {!viewer && (
        <p className="mt-3 text-sm text-muted-foreground">
          <Link href="/login" className="underline underline-offset-4">Sign in</Link> to see the lists you belong to. Or open the sample farewell without an account.
        </p>
      )}
      <ul className="mt-8">
        {(occasions.length > 0 ? occasions : samples).map((occasion) => (
          <li key={occasion.code} className="border-b border-border py-4">
            <Link href={`/o/${occasion.code}`} className="flex items-baseline justify-between gap-4">
              <span>
                <span className="display block text-3xl">{occasion.title}</span>
                <span className="text-sm text-muted-foreground">
                  For {occasion.honoreeName} · {labelOf(OCCASION_TYPES, occasion.occasionType)} · {occasion.potPrivacy === "ANONYMOUS" ? "Anonymous pot" : "Visible to the receiver"}
                </span>
              </span>
              <span className="text-sm">{formatInr(occasion.totalPaise)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/occasions/new" className="mt-8 inline-flex text-sm underline underline-offset-4">
        Start another
      </Link>
    </main>
  );
}

const samples = [
  {
    code: "raghav-farewell",
    title: "Raghav's farewell",
    honoreeName: "Raghav",
    occasionType: "FAREWELL",
    potPrivacy: "NAMED",
    totalPaise: 150000,
  },
  {
    code: "aanya-thailand",
    title: "Pitch in for Thailand",
    honoreeName: "Aanya",
    occasionType: "OTHER",
    potPrivacy: "ANONYMOUS",
    totalPaise: 350000,
  },
];
