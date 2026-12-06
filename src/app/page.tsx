import Link from "next/link";
import { LivingLine } from "@/components/living-line";
import { NoteTable } from "@/components/note-table";
import { PaperCard } from "@/components/paper-card";
import { getViewer } from "@/lib/auth";

export default async function HomePage() {
  const viewer = await getViewer();

  return (
    <main>
      <section className="mx-auto grid min-h-[calc(100svh-5rem)] w-full max-w-5xl items-center gap-10 px-5 pb-16 md:grid-cols-[1.15fr_0.85fr]">
        <div className="page-enter">
          <p className="kicker">{viewer ? `Signed in as ${viewer.displayName.split(" ")[0]}` : "A list people can actually shop from"}</p>
          <LivingLine
            text="Give the thing they actually asked for."
            className="mt-3 max-w-xl text-6xl leading-[0.92] md:text-7xl"
          />
          <p className="mt-5 max-w-md text-lg leading-7 text-muted-foreground">
            Paste a product link. When the shop sends a preview, the name, the photo, and the price land on the list. When it doesn’t, you add the photo. Someone claims it, and everyone else sees that it is taken.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={viewer ? "/occasions/new" : "/login?next=/occasions/new"} className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm text-primary-foreground">
              Start a list
            </Link>
            {viewer ? (
              <Link href="/home" className="inline-flex h-11 items-center rounded-lg border px-4 text-sm">
                Your lists
              </Link>
            ) : (
              <Link href="/login" className="inline-flex h-11 items-center rounded-lg border px-4 text-sm">
                Sign in
              </Link>
            )}
          </div>
        </div>
        <Invitation />
      </section>
      <section className="mx-auto max-w-5xl px-5 pb-16">
        <p className="kicker">How it works</p>
        <h2 className="mt-2 max-w-md text-3xl leading-none sm:text-4xl">One list. Products, not guesses.</h2>
        <NoteTable />
      </section>
      <section className="mx-auto max-w-5xl px-5 pb-20">
        <p className="kicker">The order</p>
        <h2 className="mt-2 max-w-lg text-3xl leading-none sm:text-4xl">From a link to a taken gift.</h2>
        <ol className="step-row">
          <li className="step">
            <span className="step-mark">01</span>
            <div>
              <h3 className="display text-2xl leading-none">Send the link</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Start a list for someone, a swap, or a fund, and send the link.</p>
            </div>
          </li>
          <li className="step">
            <span className="step-mark">02</span>
            <div>
              <h3 className="display text-2xl leading-none">Paste the products</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Paste shop links. Each one becomes a product with a price.</p>
            </div>
          </li>
          <li className="step">
            <span className="step-mark">03</span>
            <div>
              <h3 className="display text-2xl leading-none">Claim the gift</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Claim a gift. It stays marked taken so nobody buys it twice.</p>
            </div>
          </li>
        </ol>
        <p className="mt-2 border-t border-border pt-5 text-sm text-muted-foreground md:mt-8">
          The phone app and this website share one account.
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
          <p className="kicker">A shared list</p>
          <p className="display mt-3 text-4xl leading-none">Three things. One already taken.</p>
          <hr className="rule my-5" />
          <ul className="space-y-3 text-sm">
            <li className="flex justify-between gap-4"><span>Ceramic pour-over</span><span>₹1,850</span></li>
            <li className="flex justify-between gap-4 text-muted-foreground">
              <span>Linen shirt</span>
              <span className="selected-mark mt-0">Taken</span>
            </li>
            <li className="flex justify-between gap-4"><span>Dinner for the table</span><span>Fund</span></li>
          </ul>
          <p className="mt-6 text-xs text-muted-foreground">A taken gift stays taken. The fund can stay anonymous.</p>
        </div>
      </div>
    </PaperCard>
  );
}
