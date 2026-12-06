"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const EVERY_MS = 10 * 60 * 1000;

/** Renews the short-lived access cookie while a tab stays open. */
export function SessionKeepAlive() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    let stopped = false;
    async function renew() {
      const now = Date.now();
      if (now - last < EVERY_MS) return;
      last = now;
      const response = await fetch("/api/auth/refresh", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: "{}",
      }).catch(() => null);
      if (!stopped && response?.ok) router.refresh();
    }
    const timer = window.setInterval(() => void renew(), EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void renew();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);
  return null;
}
