import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";

const OPEN = [/^\/welcome$/, /^\/login$/, /^\/privacy$/, /^\/terms$/, /^\/faq$/];

export async function AccountGate({ children }: { children: React.ReactNode }) {
  const path = (await headers()).get("x-uphaar-path") ?? "";
  if (!path || path.startsWith("/api") || OPEN.some((pattern) => pattern.test(path))) return children;
  const viewer = await getViewer();
  if (viewer && !viewer.accountReady) redirect("/welcome");
  return children;
}
