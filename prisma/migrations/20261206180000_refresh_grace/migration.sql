-- A refresh that just rotated can be presented again for a few seconds without signing the account out.
ALTER TABLE "jwt_refresh_tokens" ADD COLUMN "consumed_at" TIMESTAMP(3);
