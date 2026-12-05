-- CreateEnum
CREATE TYPE "OccasionType" AS ENUM ('FAREWELL', 'BIRTHDAY', 'WEDDING', 'ANNIVERSARY', 'SECRET_SANTA', 'KITTY', 'TRIP_RETURN', 'OTHER');

-- CreateEnum
CREATE TYPE "OccasionSetting" AS ENUM ('OFFICE', 'PERSONAL', 'FAMILY', 'SMALL_GATHERING', 'OTHER');

-- CreateEnum
CREATE TYPE "PotPrivacy" AS ENUM ('NAMED', 'ANONYMOUS');

-- CreateEnum
CREATE TYPE "OccasionStatus" AS ENUM ('OPEN', 'SETTLED');

-- CreateEnum
CREATE TYPE "MemberRole" AS ENUM ('ORGANIZER', 'HONOREE', 'CONTRIBUTOR');

-- CreateEnum
CREATE TYPE "ItemKind" AS ENUM ('EXCLUSIVE', 'GOAL');

-- CreateEnum
CREATE TYPE "ItemPriority" AS ENUM ('MUST', 'NICE');

-- CreateEnum
CREATE TYPE "ItemStatus" AS ENUM ('OPEN', 'CLAIMED', 'PURCHASED', 'REMOVED');

-- CreateEnum
CREATE TYPE "PriceBand" AS ENUM ('UNDER_500', 'BAND_500_2K', 'BAND_2K_5K', 'BAND_5K_PLUS', 'GOAL');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "bio" TEXT NOT NULL DEFAULT '',
    "likes" TEXT NOT NULL DEFAULT '',
    "dislikes" TEXT NOT NULL DEFAULT '',
    "sizes" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jwt_refresh_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "refresh_token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "jwt_refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "occasions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "occasion_type" "OccasionType" NOT NULL,
    "setting" "OccasionSetting" NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "event_at" DATE,
    "organizer_id" TEXT NOT NULL,
    "honoree_id" TEXT,
    "honoree_name" TEXT NOT NULL,
    "status" "OccasionStatus" NOT NULL DEFAULT 'OPEN',
    "pot_privacy" "PotPrivacy" NOT NULL DEFAULT 'NAMED',
    "suggested_paise" INTEGER[],
    "target_paise" INTEGER,
    "settlement_note" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "occasions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "occasion_members" (
    "occasion_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" "MemberRole" NOT NULL,

    CONSTRAINT "occasion_members_pkey" PRIMARY KEY ("occasion_id","user_id")
);

-- CreateTable
CREATE TABLE "wishlist_items" (
    "id" TEXT NOT NULL,
    "owner_id" TEXT,
    "occasion_id" TEXT,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "amount_paise" INTEGER NOT NULL,
    "price_band" "PriceBand" NOT NULL,
    "kind" "ItemKind" NOT NULL,
    "priority" "ItemPriority" NOT NULL DEFAULT 'NICE',
    "status" "ItemStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wishlist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "claims" (
    "id" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "claimer_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contributions" (
    "id" TEXT NOT NULL,
    "occasion_id" TEXT NOT NULL,
    "item_id" TEXT,
    "contributor_id" TEXT NOT NULL,
    "amount_paise" INTEGER NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "provider" TEXT NOT NULL,
    "provider_order_id" TEXT,
    "provider_payment_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contributions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_entries" (
    "id" TEXT NOT NULL,
    "occasion_id" TEXT NOT NULL,
    "contribution_id" TEXT,
    "entry_type" TEXT NOT NULL,
    "amount_paise" INTEGER NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_handle_key" ON "users"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "jwt_refresh_tokens_refresh_token_key" ON "jwt_refresh_tokens"("refresh_token");

-- CreateIndex
CREATE INDEX "jwt_refresh_tokens_user_id_idx" ON "jwt_refresh_tokens"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "occasions_code_key" ON "occasions"("code");

-- CreateIndex
CREATE INDEX "occasions_organizer_id_idx" ON "occasions"("organizer_id");

-- CreateIndex
CREATE INDEX "occasions_honoree_id_idx" ON "occasions"("honoree_id");

-- CreateIndex
CREATE INDEX "occasion_members_user_id_idx" ON "occasion_members"("user_id");

-- CreateIndex
CREATE INDEX "wishlist_items_occasion_id_idx" ON "wishlist_items"("occasion_id");

-- CreateIndex
CREATE INDEX "wishlist_items_owner_id_idx" ON "wishlist_items"("owner_id");

-- CreateIndex
CREATE INDEX "claims_item_id_idx" ON "claims"("item_id");

-- CreateIndex
CREATE INDEX "claims_claimer_id_idx" ON "claims"("claimer_id");

-- CreateIndex
CREATE UNIQUE INDEX "contributions_provider_order_id_key" ON "contributions"("provider_order_id");

-- CreateIndex
CREATE INDEX "contributions_occasion_id_idx" ON "contributions"("occasion_id");

-- CreateIndex
CREATE INDEX "contributions_contributor_id_idx" ON "contributions"("contributor_id");

-- CreateIndex
CREATE INDEX "ledger_entries_occasion_id_idx" ON "ledger_entries"("occasion_id");

-- AddForeignKey
ALTER TABLE "jwt_refresh_tokens" ADD CONSTRAINT "jwt_refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occasions" ADD CONSTRAINT "occasions_organizer_id_fkey" FOREIGN KEY ("organizer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occasions" ADD CONSTRAINT "occasions_honoree_id_fkey" FOREIGN KEY ("honoree_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occasion_members" ADD CONSTRAINT "occasion_members_occasion_id_fkey" FOREIGN KEY ("occasion_id") REFERENCES "occasions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occasion_members" ADD CONSTRAINT "occasion_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_occasion_id_fkey" FOREIGN KEY ("occasion_id") REFERENCES "occasions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "wishlist_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_claimer_id_fkey" FOREIGN KEY ("claimer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_occasion_id_fkey" FOREIGN KEY ("occasion_id") REFERENCES "occasions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "wishlist_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_contributor_id_fkey" FOREIGN KEY ("contributor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_occasion_id_fkey" FOREIGN KEY ("occasion_id") REFERENCES "occasions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
