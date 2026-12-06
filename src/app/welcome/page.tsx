import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { CompleteAccount } from "@/components/complete-account";

export default async function WelcomePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/welcome");
  if (viewer.accountReady) redirect("/home");
  return (
    <main>
      <CompleteAccount displayName={viewer.displayName} handle={viewer.handle} />
    </main>
  );
}
