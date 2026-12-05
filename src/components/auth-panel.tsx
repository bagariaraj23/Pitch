"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/client";

export function AuthPanel({ mode = "login" }: { mode?: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/home";
  const [signingUp, setSigningUp] = useState(mode === "signup");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await api(signingUp ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify(
          signingUp ? { displayName, email, password } : { email, password },
        ),
      });
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-8 md:grid-cols-[1.1fr_0.9fr]">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <h1 className="text-4xl">{signingUp ? "Make a page" : "Come back in"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The website and the phone app share this sign-in.
          </p>
        </div>
        {signingUp && (
          <div className="space-y-1.5">
            <Label htmlFor="name">Your name</Label>
            <Input id="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required className="h-10" />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="h-10" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete={signingUp ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={8}
            className="h-10"
          />
          {signingUp && (
            <p className="text-xs text-muted-foreground">At least 8 characters, with upper and lower case and a number.</p>
          )}
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending} className="h-10 px-4">
            {pending ? "One moment" : signingUp ? "Create account" : "Sign in"}
          </Button>
          <button
            type="button"
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
            onClick={() => setSigningUp((value) => !value)}
          >
            {signingUp ? "I already have an account" : "I need an account"}
          </button>
        </div>
      </form>
      <aside className="border border-foreground/10 bg-card/70 px-5 py-6">
        <p className="kicker">How a page starts</p>
        <ol className="mt-4 space-y-4 text-sm leading-6">
          <li>You make the occasion and choose whether the pot names people to the receiver.</li>
          <li>The group gets the public link. The receiver gets a separate private link.</li>
          <li>Selected gifts show as selected. Amounts stay with the person who paid, unless the receiver is allowed to see them.</li>
        </ol>
      </aside>
    </div>
  );
}
