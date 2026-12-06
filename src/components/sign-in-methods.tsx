"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleSignIn } from "@/components/google-sign-in";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";

export function SignInMethods({
  email,
  hasPassword,
  googleLinked,
}: {
  email: string;
  hasPassword: boolean;
  googleLinked: boolean;
}) {
  const router = useRouter();
  const [linked, setLinked] = useState(googleLinked);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function unlink() {
    setPending(true);
    setError("");
    try {
      await api("/api/auth/unlink-google", { method: "POST" });
      setLinked(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove Google.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-foreground/10 bg-card/70 px-4 py-4">
      <div>
        <p className="text-sm font-medium">How you sign in</p>
        <p className="mt-1 text-sm text-muted-foreground">{email}</p>
      </div>
      <p className="text-sm text-muted-foreground">
        {hasPassword
          ? "A password is set, so this email can sign in on its own."
          : "There is no password yet. Finish the account before removing Google."}
      </p>
      {linked ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm">Google is linked to this email.</p>
          {hasPassword && (
            <Button type="button" variant="outline" className="h-10" disabled={pending} onClick={() => void unlink()}>
              {pending ? "One moment" : "Remove Google"}
            </Button>
          )}
        </div>
      ) : (
        <GoogleSignIn mode="link" linked={false} onError={setError} onLinked={setLinked} />
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
