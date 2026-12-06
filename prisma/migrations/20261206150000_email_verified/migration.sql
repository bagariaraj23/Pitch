-- A password does not prove the person owns the email. Google sign-in does.
ALTER TABLE "users" ADD COLUMN "email_verified" BOOLEAN NOT NULL DEFAULT false;
UPDATE "users" SET "email_verified" = true WHERE "google_sub" IS NOT NULL;
