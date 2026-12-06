-- Old sign-in tokens die when Google proves an email that a password had claimed.
ALTER TABLE "users" ADD COLUMN "session_version" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "users_listed_display_name_idx" ON "users"("listed", "display_name");
CREATE INDEX "jwt_refresh_tokens_expires_at_idx" ON "jwt_refresh_tokens"("expires_at");
CREATE INDEX "occasions_organizer_id_created_at_idx" ON "occasions"("organizer_id", "created_at");
DROP INDEX IF EXISTS "occasions_organizer_id_idx";
CREATE INDEX "wishlist_items_occasion_id_status_idx" ON "wishlist_items"("occasion_id", "status");
DROP INDEX IF EXISTS "wishlist_items_occasion_id_idx";
CREATE INDEX "wishlist_items_owner_id_occasion_id_created_at_idx" ON "wishlist_items"("owner_id", "occasion_id", "created_at");
DROP INDEX IF EXISTS "wishlist_items_owner_id_idx";

-- A title alone must not be enough to open a list. Existing links gain a random suffix.
UPDATE "occasions"
SET "code" = left("code", 60) || '-' || substr(md5("id"::text || random()::text), 1, 12)
WHERE "code" !~ '-[A-Za-z0-9_-]{12}$';
