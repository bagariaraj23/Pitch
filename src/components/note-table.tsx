"use client";

import { useState } from "react";

const notes = [
  {
    kicker: "The link",
    title: "Paste the shop page",
    line: "When the shop sends a preview, the name, photo, and price fill in. When it doesn’t, you add the photo. The link still opens the product.",
    turn: "-7deg",
  },
  {
    kicker: "Taken",
    title: "One person, one gift",
    line: "Claiming a product stamps it taken. The next person picks something else.",
    turn: "4deg",
  },
  {
    kicker: "The pot",
    title: "Or pay together",
    line: "A fund has a total. You choose whether the receiver can see who paid.",
    turn: "-2deg",
  },
  {
    kicker: "Private",
    title: "Two different links",
    line: "The group gets the list. The person receiving gets a separate link to claim it.",
    turn: "6deg",
  },
  {
    kicker: "Yours",
    title: "Same account",
    line: "The website and the phone use one sign-in. Your lists stay with you.",
    turn: "-5deg",
  },
];

export function NoteTable() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="note-table" aria-label="How a list works">
      {notes.map((note, index) => {
        const shown = open === index;
        return (
          <button
            key={note.title}
            type="button"
            className={`note ${shown ? "is-open" : ""}`}
            style={{ ["--turn" as string]: note.turn }}
            aria-expanded={shown}
            onClick={() => setOpen(shown ? null : index)}
          >
            <span className="kicker">{note.kicker}</span>
            <span className="display mt-2 block text-2xl leading-none">{note.title}</span>
            <span className={`mt-3 block text-sm leading-6 text-muted-foreground ${shown ? "" : "note-line"}`}>
              {note.line}
            </span>
          </button>
        );
      })}
    </div>
  );
}
