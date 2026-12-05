import Link from "next/link";
import { LivingLine } from "@/components/living-line";
import { NoteTable } from "@/components/note-table";
import { PaperCard } from "@/components/paper-card";

export default function HomePage() {
  return (
    <main>
      <section className="mx-auto grid min-h-[calc(100svh-5rem)] w-full max-w-5xl items-center gap-10 px-5 pb-16 md:grid-cols-[1.15fr_0.85fr]">
        <div className="page-enter">
          <p className="kicker">For the people who already know you</p>
          <LivingLine
            text="Give the thing they actually asked for."
            className="mt-3 max-w-xl text-6xl leading-[0.92] md:text-7xl"
          />
          <p className="mt-5 max-w-md text-lg leading-7 text-muted-foreground">
            One link for a farewell, a birthday, a kitty, or a trip. They list what they want. You select a gift or chip in. The same present does not show up twice.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/occasions/new" className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm text-primary-foreground">
              Start an occasion
            </Link>
            <Link href="/login" className="inline-flex h-11 items-center rounded-lg border px-4 text-sm">
              Sign in
            </Link>
          </div>
        </div>
        <Invitation />
      </section>
      <section className="mx-auto max-w-5xl px-5 pb-16">
        <p className="kicker">On the table</p>
        <h2 className="mt-2 max-w-md text-4xl leading-none">Lift a note. The rule is the same on every one.</h2>
        <NoteTable />
      </section>
      <section className="mx-auto max-w-5xl px-5 pb-20">
        <hr className="rule" />
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          <li>
            <p className="kicker">01</p>
            <p className="mt-2 text-lg">Share the link with the group and with the person it’s for.</p>
          </li>
          <li>
            <p className="kicker">02</p>
            <p className="mt-2 text-lg">They add wishes by price. Someone marks a gift selected.</p>
          </li>
          <li>
            <p className="kicker">03</p>
            <p className="mt-2 text-lg">Chip in together. Choose whether the receiver sees who paid.</p>
          </li>
        </ol>
        <p className="mt-10 text-sm text-muted-foreground">
          The phone app and this website share one account. Make an occasion, then send the link.
        </p>
      </section>
    </main>
  );
}

function Invitation() {
  return (
    <PaperCard>
    <div className="page-enter relative mx-auto w-full max-w-sm">
      <div className="absolute -left-6 top-8 h-40 w-40 rounded-full border border-primary/30" aria-hidden />
      <div className="relative border border-foreground/15 bg-card/80 px-6 py-7 shadow-[0_18px_40px_-28px_oklch(0.27_0.03_155)] backdrop-blur-sm">
        <p className="kicker">Farewell · Office</p>
        <p className="display mt-3 text-4xl leading-none">Raghav’s farewell</p>
        <p className="mt-2 text-sm text-muted-foreground">For Raghav · 18 December</p>
        <hr className="rule my-5" />
        <ul className="space-y-3 text-sm">
          <li className="flex justify-between gap-4"><span>A plain notebook</span><span>₹450</span></li>
          <li className="flex justify-between gap-4 text-muted-foreground">
            <span>Indigo linen shirt</span>
            <span className="selected-mark mt-0">Selected</span>
          </li>
          <li className="flex justify-between gap-4"><span>Dinner for the team</span><span>Pitch in</span></li>
        </ul>
        <p className="mt-6 text-xs text-muted-foreground">The pot shows a total. It does not show who paid.</p>
      </div>
    </div>
    </PaperCard>
  );
}
