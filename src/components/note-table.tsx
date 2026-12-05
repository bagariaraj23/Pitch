"use client";

import { useState } from "react";

const notes = [
  {
    kicker: "Farewell",
    title: "The shirt is taken",
    line: "It stays marked Selected. The next person picks something else.",
    turn: "-7deg",
  },
  {
    kicker: "Birthday",
    title: "Under ₹500",
    line: "Still open. Small wishes sit next to the bigger ones.",
    turn: "4deg",
  },
  {
    kicker: "Kitty",
    title: "Dinner, not a mug",
    line: "The group pitches into one pot. Nobody buys the same thing twice.",
    turn: "-2deg",
  },
  {
    kicker: "Trip",
    title: "Anonymous pot",
    line: "The total is public. Who paid, and how much, stays hidden.",
    turn: "6deg",
  },
  {
    kicker: "Secret Santa",
    title: "One person, one gift",
    line: "You see that it is selected. You do not see who selected it.",
    turn: "-5deg",
  },
];

export function NoteTable() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="note-table" aria-label="Example occasions">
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
