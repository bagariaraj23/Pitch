ALTER TABLE "occasions" ADD COLUMN IF NOT EXISTS "linked_user_id" TEXT;
CREATE INDEX IF NOT EXISTS "occasions_linked_user_id_idx" ON "occasions"("linked_user_id");
DO $$ BEGIN
  ALTER TABLE "occasions" ADD CONSTRAINT "occasions_linked_user_id_fkey" FOREIGN KEY ("linked_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
