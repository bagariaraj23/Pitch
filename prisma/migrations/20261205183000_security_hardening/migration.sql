-- Receiver invites are an email match or a one-time token, never an open button.
ALTER TABLE "occasions" ADD COLUMN IF NOT EXISTS "honoree_email" TEXT;
ALTER TABLE "occasions" ADD COLUMN IF NOT EXISTS "honoree_invite_hash" TEXT;

CREATE INDEX IF NOT EXISTS "occasions_honoree_email_idx" ON "occasions"("honoree_email");

-- One captured payment credits the pot once.
CREATE UNIQUE INDEX IF NOT EXISTS "contributions_provider_payment_id_key"
  ON "contributions"("provider_payment_id");

CREATE INDEX IF NOT EXISTS "contributions_occasion_id_status_idx"
  ON "contributions"("occasion_id", "status");

CREATE UNIQUE INDEX IF NOT EXISTS "ledger_entries_contribution_id_key"
  ON "ledger_entries"("contribution_id");
