import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";
import { AuthSkeleton } from "@/components/page-skeleton";

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <main className="mx-auto max-w-4xl px-5 pb-20">
        <AuthPanel />
      </main>
    </Suspense>
  );
}
