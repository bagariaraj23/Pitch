CREATE UNIQUE INDEX "claims_one_active" ON "claims" ("item_id") WHERE "status" = 'active';
