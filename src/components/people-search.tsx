"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PeopleSearch({ query }: { query: string }) {
  const router = useRouter();
  const [value, setValue] = useState(query);

  return (
    <form
      className="mt-6 max-w-md"
      onSubmit={(event) => {
        event.preventDefault();
        const next = value.trim();
        router.push(next ? `/people?q=${encodeURIComponent(next)}` : "/people");
      }}
    >
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="A name, a city, or something they like"
          className="h-10"
          aria-label="Find a person"
        />
        <Button type="submit" variant="outline" className="h-10">Find</Button>
      </div>
    </form>
  );
}
