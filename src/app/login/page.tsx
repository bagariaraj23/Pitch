import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-4xl px-5 pb-20">
      <Suspense>
        <AuthPanel />
      </Suspense>
    </main>
  );
}
