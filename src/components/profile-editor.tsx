"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/client";

type User = {
  displayName: string;
  handle: string;
  bio: string;
  likes: string;
  dislikes: string;
  sizes: string;
  city: string;
};

export function ProfileEditor({ user }: { user: User }) {
  const router = useRouter();
  const [form, setForm] = useState(user);
  const [wishTitle, setWishTitle] = useState("");
  const [wishPrice, setWishPrice] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function set<K extends keyof User>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-10 px-5 pb-20 md:grid-cols-2">
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          try {
            await api("/api/users/me", { method: "PATCH", body: JSON.stringify(form) });
            setMessage("Saved.");
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save.");
          }
        }}
      >
        <p className="kicker">Your page</p>
        <h1 className="text-4xl">{user.displayName}</h1>
        <p className="text-sm text-muted-foreground">pitch.app/u/{user.handle}</p>
        <Field label="Name" value={form.displayName} onChange={(value) => set("displayName", value)} />
        <Field label="City" value={form.city} onChange={(value) => set("city", value)} />
        <div className="space-y-1.5">
          <Label>A line about you</Label>
          <Textarea value={form.bio} onChange={(event) => set("bio", event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Likes</Label>
          <Textarea value={form.likes} onChange={(event) => set("likes", event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Please don’t get me</Label>
          <Textarea value={form.dislikes} onChange={(event) => set("dislikes", event.target.value)} />
        </div>
        <Field label="Sizes" value={form.sizes} onChange={(value) => set("sizes", value)} />
        {error && <p className="text-sm text-destructive">{error}</p>}
        {message && <p className="text-sm">{message}</p>}
        <Button type="submit" className="h-10">Save</Button>
        <Button
          type="button"
          variant="ghost"
          className="h-10"
          onClick={async () => {
            await api("/api/auth/logout", { method: "POST" });
            router.push("/");
            router.refresh();
          }}
        >
          Sign out
        </Button>
      </form>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          try {
            await api("/api/users/me/wishes", {
              method: "POST",
              body: JSON.stringify({ title: wishTitle, amountRupees: Number(wishPrice) }),
            });
            setWishTitle("");
            setWishPrice("");
            setMessage("Wish added.");
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not add that.");
          }
        }}
      >
        <h2 className="text-3xl">Standing wishes</h2>
        <p className="text-sm text-muted-foreground">Things you’d like even when there isn’t an occasion. Others see the list. Only you see who selected one.</p>
        <Field label="Wish" value={wishTitle} onChange={setWishTitle} />
        <Field label="Price in rupees" value={wishPrice} onChange={setWishPrice} />
        <Button type="submit" variant="outline" className="h-10">Add wish</Button>
      </form>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} className="h-10" />
    </div>
  );
}
