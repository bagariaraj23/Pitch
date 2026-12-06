"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

type GoogleAccounts = {
  accounts: {
    id: {
      initialize: (config: {
        client_id: string;
        callback: (response: { credential?: string }) => void;
        auto_select: boolean;
        cancel_on_tap_outside: boolean;
      }) => void;
      renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleAccounts;
  }
}

function loadGis() {
  if (window.google?.accounts?.id) return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>('script[data-gis="1"]');
  if (existing) {
    return new Promise<void>((resolve, reject) => {
      if (window.google?.accounts?.id) resolve();
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Could not load Google sign-in.")), { once: true });
    });
  }
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.dataset.gis = "1";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Google sign-in."));
    document.head.appendChild(script);
  });
}

export function GoogleSignIn({
  next = "/home",
  ofAge = false,
  requireAge = false,
  mode = "session",
  linked = false,
  onError,
}: {
  next?: string;
  ofAge?: boolean;
  requireAge?: boolean;
  mode?: "session" | "link";
  linked?: boolean;
  onError?: (message: string) => void;
}) {
  const router = useRouter();
  const host = useRef<HTMLDivElement>(null);
  const ofAgeRef = useRef(ofAge);
  ofAgeRef.current = ofAge;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const [clientId, setClientId] = useState<string | null>(null);
  const [known, setKnown] = useState(false);
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState(linked);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/google", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ clientId?: string | null }>)
      .then((config) => {
        if (cancelled) return;
        setClientId(config.clientId || null);
        setKnown(true);
      })
      .catch(() => {
        if (!cancelled) setKnown(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!clientId || done || (requireAge && !ofAge)) return;
    let cancelled = false;
    (async () => {
      try {
        await loadGis();
        if (cancelled || !host.current || !window.google) return;
        host.current.replaceChildren();
        window.google.accounts.id.initialize({
          client_id: clientId,
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: (response) => {
            const credential = response.credential;
            if (!credential) {
              onErrorRef.current?.("Google did not return a sign-in token.");
              return;
            }
            const path = mode === "link" ? "/api/auth/link-google" : "/api/auth/google";
            const body = mode === "link"
              ? { idToken: credential }
              : { idToken: credential, ...(ofAgeRef.current ? { ofAge: true } : {}) };
            void api(path, { method: "POST", body: JSON.stringify(body) })
              .then(() => {
                if (mode === "link") {
                  setDone(true);
                  router.refresh();
                  return;
                }
                const destination = next.startsWith("/") && !next.startsWith("//") ? next : "/home";
                router.push(destination);
                router.refresh();
              })
              .catch((err: unknown) => {
                onErrorRef.current?.(err instanceof Error ? err.message : "Google sign-in failed.");
              });
          },
        });
        const width = Math.min(320, Math.max(240, host.current.clientWidth || 280));
        window.google.accounts.id.renderButton(host.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: mode === "link" ? "continue_with" : "signin_with",
          shape: "rectangular",
          width,
          logo_alignment: "left",
        });
      } catch (err) {
        if (!cancelled) setProblem(err instanceof Error ? err.message : "Could not load Google sign-in.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clientId, done, mode, next, ofAge, requireAge, router]);

  if (!known || !clientId) return null;
  if (done) return <p className="text-sm text-muted-foreground">Google is linked to this email.</p>;
  if (requireAge && !ofAge) {
    return <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">Confirm you are 16 or older to use Google.</p>;
  }

  return (
    <div className={mode === "session" ? "mt-4 border-t pt-4" : ""}>
      {problem && <p className="mb-2 text-sm text-destructive">{problem}</p>}
      <div ref={host} className="min-h-10" />
    </div>
  );
}
