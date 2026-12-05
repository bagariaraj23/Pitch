"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/client";
import { OCCASION_TYPES, SETTINGS } from "@/lib/money";

export function CreateOccasionForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [honoreeName, setHonoreeName] = useState("");
  const [occasionType, setOccasionType] = useState("FAREWELL");
  const [setting, setSetting] = useState("OFFICE");
  const [eventAt, setEventAt] = useState("");
  const [note, setNote] = useState("");
  const [potPrivacy, setPotPrivacy] = useState<"NAMED" | "ANONYMOUS">("NAMED");
  const [selfHonoree, setSelfHonoree] = useState(false);
  const [honoreeEmail, setHonoreeEmail] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<{ code: string; receiverClaimToken: string | null } | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const result = await api<{ code: string; receiverClaimToken: string | null }>("/api/occasions", {
        method: "POST",
        body: JSON.stringify({
          title,
          honoreeName: selfHonoree ? "Me" : honoreeName,
          honoreeEmail: selfHonoree ? undefined : honoreeEmail,
          occasionType,
          setting,
          note,
          eventAt: eventAt || null,
          potPrivacy,
          suggestedRupees: [200, 500, 1000],
          selfHonoree,
        }),
      });
      if (result.receiverClaimToken) {
        setCreated(result);
        return;
      }
      router.push(`/o/${result.code}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create that.");
    } finally {
      setPending(false);
    }
  }

  if (created?.receiverClaimToken && typeof window !== "undefined") {
    const claimLink = `${window.location.origin}/o/${created.code}?claim=${created.receiverClaimToken}`;
    const publicLink = `${window.location.origin}/o/${created.code}`;
    return (
      <div className="mx-auto max-w-xl space-y-5 px-5 pb-20">
        <p className="kicker">Send these separately</p>
        <h1 className="text-5xl">Two links</h1>
        <div className="space-y-2">
          <p className="text-sm font-medium">For the group</p>
          <p className="break-all text-sm text-muted-foreground">{publicLink}</p>
        </div>
        <div className="space-y-2 rounded-2xl border p-4">
          <p className="text-sm font-medium">Only for the receiver</p>
          <p className="text-sm leading-6 text-muted-foreground">
            This is shown once. Anyone with it can claim the page as the receiver and, on a named pot, see who paid.
          </p>
          <p className="break-all text-sm">{claimLink}</p>
        </div>
        <Button type="button" className="h-10 px-4" onClick={() => router.push(`/o/${created.code}`)}>
          Open the occasion
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-xl space-y-5 px-5 pb-20">
      <div>
        <p className="kicker">New occasion</p>
        <h1 className="mt-2 text-5xl">One link for the whole group</h1>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="title">What are you calling it</Label>
        <Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Raghav's farewell" required className="h-10" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Occasion" value={occasionType} onChange={setOccasionType} options={OCCASION_TYPES} />
        <Field label="Setting" value={setting} onChange={setSetting} options={SETTINGS} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="when">When</Label>
        <Input id="when" type="date" value={eventAt} onChange={(event) => setEventAt(event.target.value)} className="h-10" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={selfHonoree} onChange={(event) => setSelfHonoree(event.target.checked)} />
        This list is for me
      </label>
      {!selfHonoree && (
        <div className="space-y-1.5">
          <Label htmlFor="who">Who is it for</Label>
          <Input id="who" value={honoreeName} onChange={(event) => setHonoreeName(event.target.value)} placeholder="Raghav" required className="h-10" />
        </div>
      )}
      {!selfHonoree && (
        <div className="space-y-1.5">
          <Label htmlFor="email">Their email</Label>
          <Input id="email" type="email" value={honoreeEmail} onChange={(event) => setHonoreeEmail(event.target.value)} placeholder="raghav@example.com" required className="h-10" />
          <p className="text-xs text-muted-foreground">Only this account, or the private link, can claim the page. The email is not shown on the occasion.</p>
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="note">A line for the group</Label>
        <Textarea id="note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Last Friday at the studio. No more mugs." />
      </div>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Who can see each chip-in</legend>
        <PrivacyChoice
          checked={potPrivacy === "NAMED"}
          onSelect={() => setPotPrivacy("NAMED")}
          title="Visible to the receiver"
          body="They see who paid and how much. You, as organizer, and the other gifters only see the total."
        />
        <PrivacyChoice
          checked={potPrivacy === "ANONYMOUS"}
          onSelect={() => setPotPrivacy("ANONYMOUS")}
          title="Anonymous pot"
          body="Open to anyone with the link. People pay whatever they want. The receiver and the organizer cannot see who paid or how much."
          anonymous
        />
      </fieldset>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={pending} className="h-10 px-4">
        {pending ? "Creating" : "Create the link"}
      </Button>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { id: string; label: string }[];
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <select className="h-10 w-full rounded-lg border bg-transparent px-2 text-sm" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.id} value={option.id}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

function PrivacyChoice({
  checked,
  onSelect,
  title,
  body,
  anonymous = false,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  body: string;
  anonymous?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-2xl border p-4 text-left ${anonymous && checked ? "banner-anonymous border-transparent" : checked ? "banner-named border-transparent" : "bg-transparent"}`}
    >
      <p className="text-sm font-medium">{checked ? "Selected · " : ""}{title}</p>
      <p className="mt-1 text-sm leading-6 opacity-90">{body}</p>
    </button>
  );
}
