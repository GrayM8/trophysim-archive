-- Record spec keys confirmed unpublished by the manufacturer.
-- Additive only: one nullable-with-default column, no data rewritten.
-- Applied by hand (never db:push --force against the shared prod DB).

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS specs_unavailable jsonb NOT NULL DEFAULT '[]'::jsonb;
