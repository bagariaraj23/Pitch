import type { ReactNode } from "react";

export function ProsePage({
  kicker,
  title,
  lede,
  children,
}: {
  kicker: string;
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-2xl px-5 pb-20">
      <p className="kicker">{kicker}</p>
      <h1 className="mt-2 text-5xl leading-none">{title}</h1>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">{lede}</p>
      <div className="mt-10 space-y-8 text-sm leading-6">{children}</div>
    </main>
  );
}

export function ProseSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-2 space-y-3 text-muted-foreground">{children}</div>
    </section>
  );
}
