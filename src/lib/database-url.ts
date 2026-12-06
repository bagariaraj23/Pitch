/** Where the running app stores rows. */
export type DatabaseStore = "neon" | "cursor";

/**
 * Neon connection for the published app. When this is set, it wins over
 * DATABASE_URL, which is local Docker or the database Cursor attaches.
 */
export function databaseStore(): DatabaseStore {
  return process.env.UPHAAR_DATABASE_URL?.trim() ? "neon" : "cursor";
}

/** URL Prisma uses for requests. Adds pooler flags when the host is Neon's pooler. */
export function runtimeDatabaseUrl(): string | undefined {
  const neon = process.env.UPHAAR_DATABASE_URL?.trim();
  if (neon) return forPrismaPool(neon);
  const platform = process.env.DATABASE_URL?.trim();
  return platform || undefined;
}

/**
 * URL for `prisma migrate deploy`. Prefers the direct Neon string, then the
 * pooled one with the pooler host removed, then DATABASE_URL.
 */
export function migrationDatabaseUrl(): string {
  const direct = process.env.UPHAAR_DIRECT_URL?.trim() || "";
  const pooled = process.env.UPHAAR_DATABASE_URL?.trim() || "";
  const platform = process.env.DATABASE_URL?.trim() || "";
  return toDirect(direct || pooled || platform);
}

function toDirect(url: string): string {
  return url.replace("-pooler.", ".");
}

function forPrismaPool(url: string): string {
  if (!url.includes("-pooler.")) return url;
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has("pgbouncer")) parsed.searchParams.set("pgbouncer", "true");
    if (!parsed.searchParams.has("connection_limit")) {
      parsed.searchParams.set("connection_limit", "1");
    }
    if (!parsed.searchParams.has("sslmode")) parsed.searchParams.set("sslmode", "require");
    return parsed.toString();
  } catch {
    return url;
  }
}
