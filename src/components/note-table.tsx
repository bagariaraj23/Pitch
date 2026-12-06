const notes = [
  {
    kicker: "The link",
    title: "Paste the shop page",
    line: "When the shop sends a preview, the name, photo, and price fill in. When it doesn’t, you add the photo. The link still opens the product.",
  },
  {
    kicker: "Taken",
    title: "One person, one gift",
    line: "Claiming a product stamps it taken. The next person picks something else.",
  },
  {
    kicker: "The pot",
    title: "Or pay together",
    line: "A fund has a total. You choose whether the receiver can see who paid.",
  },
  {
    kicker: "Private",
    title: "Two different links",
    line: "The group gets the list. The person receiving gets a separate link to claim it.",
  },
  {
    kicker: "Yours",
    title: "Same account",
    line: "The website and the phone use one sign-in. Your lists stay with you.",
  },
];

export function NoteTable() {
  return (
    <div className="note-table">
      {notes.map((note) => (
        <article key={note.title} className="note">
          <p className="kicker">{note.kicker}</p>
          <h3 className="display mt-2 text-2xl leading-none">{note.title}</h3>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{note.line}</p>
        </article>
      ))}
    </div>
  );
}
