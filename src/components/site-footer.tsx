import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-5xl flex-wrap gap-x-5 gap-y-2 px-5 pb-10 text-xs text-muted-foreground">
      <Link href="/faq" className="py-1 hover:text-foreground">FAQ</Link>
      <Link href="/privacy" className="py-1 hover:text-foreground">Privacy</Link>
      <Link href="/terms" className="py-1 hover:text-foreground">Terms</Link>
    </footer>
  );
}
