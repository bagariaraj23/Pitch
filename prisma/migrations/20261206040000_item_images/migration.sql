ALTER TABLE "wishlist_items" ADD COLUMN IF NOT EXISTS "image_type" TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS "item_images" (
    "item_id" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,
    "type" TEXT NOT NULL,
    CONSTRAINT "item_images_pkey" PRIMARY KEY ("item_id")
);

DO $$ BEGIN
  ALTER TABLE "item_images" ADD CONSTRAINT "item_images_item_id_fkey"
    FOREIGN KEY ("item_id") REFERENCES "wishlist_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
