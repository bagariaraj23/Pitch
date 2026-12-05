"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";
import { formatInr } from "@/lib/money";

export type ShelfWish = {
  id: string;
  title: string;
  url: string;
  imageUrl: string;
  merchant: string;
  note: string;
  amountPaise: number;
  status: string;
  youSelected?: boolean;
};

export function Shelf({
  wishes,
  mine,
  signedIn,
  handle,
}: {
  wishes: ShelfWish[];
  mine: boolean;
  signedIn: boolean;
  handle: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function act(id: string, path: string) {
    setBusy(id);
    setError("");
    try {
      await api(path, { method: "POST" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not go through.");
    } finally {
      setBusy("");
    }
  }

  if (wishes.length === 0) {
    return <p className="mt-4 text-sm text-muted-foreground">Nothing on the shelf yet.</p>;
  }

  return (
    <ul className="mt-4">
      {wishes.map((wish) => {
        const taken = wish.status === "CLAIMED" || wish.status === "SELECTED" || wish.status === "PURCHASED";
        const label = wish.youSelected ? "You are bringing this" : "Taken";
        return (
          <li key={wish.id} className={`gift ${taken ? "is-selected" : ""}`}>
            <div className="gift-card">
              {wish.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={wish.imageUrl} alt="" className="gift-thumb" onError={(event) => { event.currentTarget.style.display = "none"; }} />
              ) : (
                <div className="gift-thumb" aria-hidden />
              )}
              <div>
                <p className="gift-title font-medium">{wish.title}</p>
                <p className="text-sm text-muted-foreground">
                  {formatInr(wish.amountPaise)}
                  {wish.merchant ? ` · ${wish.merchant}` : ""}
                </p>
                {wish.note && <p className="text-sm text-muted-foreground">{wish.note}</p>}
                {wish.url && (
                  <a className="text-sm underline-offset-4 hover:underline" href={wish.url} target="_blank" rel="noreferrer">
                    Open the product
                  </a>
                )}
                {taken && <p className="selected-mark">{label}</p>}
              </div>
            </div>
            {!mine && taken && wish.youSelected && (
              <Button variant="ghost" className="h-8" disabled={busy === wish.id} onClick={() => act(wish.id, `/api/items/${wish.id}/release`)}>
                Put back
              </Button>
            )}
            {!mine && !taken && (
              <Button
                variant="outline"
                className="h-8"
                disabled={busy === wish.id}
                onClick={() => {
                  if (!signedIn) {
                    window.location.href = `/login?next=/u/${handle}`;
                    return;
                  }
                  void act(wish.id, `/api/items/${wish.id}/claim`);
                }}
              >
                I&apos;ll get this
              </Button>
            )}
          </li>
        );
      })}
      {error && <li className="py-2 text-sm text-destructive">{error}</li>}
    </ul>
  );
}
