-- The wider People directory is opt-in. Sharing a list still shows that person.
ALTER TABLE "users" ALTER COLUMN "listed" SET DEFAULT false;
UPDATE "users" SET "listed" = false;
