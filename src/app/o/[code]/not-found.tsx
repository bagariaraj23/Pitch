import Link from "next/link";

export default function MissingOccasion() {
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <h1 className="text-5xl">That link has gone quiet.</h1>
      <p className="mt-3 text-muted-foreground">Check the address, or start a new occasion.</p>
      <Link href="/occasions/new" className="mt-6 inline-flex text-sm underline underline-offset-4">
        Start one
      </Link>
    </main>
  );
}
