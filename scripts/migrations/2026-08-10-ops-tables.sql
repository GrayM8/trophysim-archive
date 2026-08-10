-- Admin dashboard foundation: leads, cron run history, affiliate pipeline.
-- Additive only — CREATE TABLE IF NOT EXISTS, no ALTER/DROP on existing tables.
-- Applied by hand (never db:push --force against the shared prod DB).

CREATE TABLE IF NOT EXISTS leads (
  id               text PRIMARY KEY,
  name             text NOT NULL,
  email            text NOT NULL,
  phone            text,
  company          text,
  company_address  text,
  audience         text,
  budget           text,
  message          text NOT NULL,
  source           text,
  build_slug       text,
  list_code        text,
  email_sent       boolean NOT NULL DEFAULT false,
  email_error      text,
  status           text NOT NULL DEFAULT 'new',
  notes            text,
  created_at       timestamp NOT NULL DEFAULT now(),
  updated_at       timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS leads_created_at_idx ON leads (created_at);
CREATE INDEX IF NOT EXISTS leads_status_idx     ON leads (status);

CREATE TABLE IF NOT EXISTS cron_runs (
  id           text PRIMARY KEY,
  job          text NOT NULL,
  started_at   timestamp NOT NULL DEFAULT now(),
  finished_at  timestamp,
  status       text NOT NULL DEFAULT 'running',
  duration_ms  integer,
  result       jsonb,
  error        text
);
CREATE INDEX IF NOT EXISTS cron_runs_job_started_idx ON cron_runs (job, started_at);

CREATE TABLE IF NOT EXISTS affiliate_programs (
  id                  text PRIMARY KEY,
  name                text NOT NULL,
  kind                text NOT NULL DEFAULT 'direct',
  network             text,
  brand_ids           jsonb NOT NULL DEFAULT '[]'::jsonb,
  status              text NOT NULL DEFAULT 'not_started',
  blocked_on          text NOT NULL DEFAULT 'agent',
  owner               text,
  next_action         text,
  due_at              timestamp,
  signup_url          text,
  program_url         text,
  contact_email       text,
  contact_name        text,
  commission_note     text,
  cookie_days         integer,
  payout_note         text,
  restrictions        text,
  link_format         text,
  publisher_id        text,
  has_product_feed    boolean,
  feed_url            text,
  feed_note           text,
  adapter_implemented boolean NOT NULL DEFAULT false,
  applied_at          timestamp,
  approved_at         timestamp,
  notes               text,
  created_at          timestamp NOT NULL DEFAULT now(),
  updated_at          timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS affiliate_programs_status_idx     ON affiliate_programs (status);
CREATE INDEX IF NOT EXISTS affiliate_programs_blocked_on_idx ON affiliate_programs (blocked_on);
