import { execSync } from "node:child_process";

function migrationDatabaseUrl() {
  const direct = process.env.UPHAAR_DIRECT_URL?.trim() || "";
  const pooled = process.env.UPHAAR_DATABASE_URL?.trim() || "";
  const platform = process.env.DATABASE_URL?.trim() || "";
  // Keep this in step with migrationDatabaseUrl in src/lib/database-url.ts.
  return (direct || pooled || platform).replace("-pooler.", ".");
}

const url = migrationDatabaseUrl();
if (url === "") {
  console.log("migrate: no database url, skipping");
  process.exit(0);
}

execSync("npx prisma migrate deploy", {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: url },
});
