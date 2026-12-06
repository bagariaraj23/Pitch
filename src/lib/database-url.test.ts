import assert from "node:assert/strict";
import { databaseStore, migrationDatabaseUrl, runtimeDatabaseUrl } from "./database-url";

const previous = {
  UPHAAR_DATABASE_URL: process.env.UPHAAR_DATABASE_URL,
  UPHAAR_DIRECT_URL: process.env.UPHAAR_DIRECT_URL,
  DATABASE_URL: process.env.DATABASE_URL,
};

function setEnv(name: keyof typeof previous, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

function restore() {
  for (const name of Object.keys(previous) as (keyof typeof previous)[]) {
    setEnv(name, previous[name]);
  }
}

const local = "postgresql://uphaar@localhost:5432/uphaar";
const pooled =
  "postgresql://neondb_owner:secret@ep-example-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";
const direct =
  "postgresql://neondb_owner:secret@ep-example.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";

setEnv("UPHAAR_DATABASE_URL", "");
setEnv("UPHAAR_DIRECT_URL", "");
setEnv("DATABASE_URL", local);
assert.equal(databaseStore(), "cursor");
assert.equal(runtimeDatabaseUrl(), local);
assert.equal(migrationDatabaseUrl(), local);

setEnv("UPHAAR_DATABASE_URL", pooled);
setEnv("UPHAAR_DIRECT_URL", direct);
assert.equal(databaseStore(), "neon");
const runtime = runtimeDatabaseUrl() ?? "";
assert.match(runtime, /-pooler\./);
assert.match(runtime, /pgbouncer=true/);
assert.match(runtime, /connection_limit=1/);
assert.equal(migrationDatabaseUrl(), direct);

setEnv("UPHAAR_DIRECT_URL", "");
const migrated = migrationDatabaseUrl();
assert.equal(migrated.includes("-pooler."), false);
assert.match(migrated, /ep-example\.c-5/);

restore();
console.log("database url checks passed");
