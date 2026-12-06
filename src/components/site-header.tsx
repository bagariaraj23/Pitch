import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { Portrait } from "@/components/portrait";

export async function SiteHeader() {
  const viewer = await getViewer();

  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
      <Link href="/" className="display text-2xl tracking-tight">
        Pitch
      </Link>
      <nav className="flex items-center gap-4 text-sm">
        <Link href="/home" className="text-muted-foreground hover:text-foreground">
          Yours
        </Link>
        <Link href="/people" className="text-muted-foreground hover:text-foreground">
          People
        </Link>
        <Link href="/occasions/new" className="text-muted-foreground hover:text-foreground">
          New
        </Link>
        {viewer ? (
          <Link href="/me" className="inline-flex items-center gap-2 hover:text-foreground">
            {viewer.hasAvatar && <Portrait small name={viewer.displayName} src={`/api/users/${viewer.handle}/avatar`} />}
            {viewer.displayName.split(" ")[0]}
          </Link>
        ) : (
          <Link href="/login" className="hover:text-foreground">
            Sign in
          </Link>
        )}
      </nav>
    </header>
  );
}
