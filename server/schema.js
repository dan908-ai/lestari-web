export const SCHEMA = `
CREATE TABLE IF NOT EXISTS accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  password_hash text NOT NULL,
  name text NOT NULL,
  role text NOT NULL DEFAULT 'owner',
  is_demo boolean NOT NULL DEFAULT false,
  failed_logins int NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS accounts_email_uq ON accounts (lower(email));

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  user_agent text
);
CREATE INDEX IF NOT EXISTS sessions_account_idx ON sessions (account_id);

CREATE TABLE IF NOT EXISTS businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  nib text,
  wa text NOT NULL,
  invoice_email text NOT NULL,
  plan_id text NOT NULL,
  trial boolean NOT NULL DEFAULT true,
  started_on date NOT NULL,
  trial_ends date,
  pickup_days text NOT NULL,
  pickup_window text NOT NULL DEFAULT '09.00–11.00',
  auto_deduct boolean NOT NULL DEFAULT true,
  wa_reminder boolean NOT NULL DEFAULT true,
  auto_invoice boolean NOT NULL DEFAULT true,
  pay_method text NOT NULL DEFAULT 'qris',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS businesses_account_uq ON businesses (account_id);

CREATE TABLE IF NOT EXISTS outlets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name text NOT NULL,
  address text NOT NULL,
  unload_window text NOT NULL,
  access text NOT NULL,
  est_kg_week numeric NOT NULL DEFAULT 0,
  est_liter_week numeric NOT NULL DEFAULT 0,
  bin_code text,
  bin_status text NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS surveys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  date date NOT NULL,
  time text NOT NULL,
  status text NOT NULL DEFAULT 'scheduled'
);
CREATE INDEX IF NOT EXISTS surveys_slot_idx ON surveys (date, time);

CREATE TABLE IF NOT EXISTS pickups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  date date NOT NULL,
  kind text NOT NULL DEFAULT 'fw',
  status text NOT NULL DEFAULT 'scheduled',
  extra_kg int NOT NULL DEFAULT 0,
  skip_reason text,
  kg numeric,
  liter numeric,
  grade text,
  driver text,
  is_extra boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX IF NOT EXISTS pickups_regular_uq ON pickups (business_id, date) WHERE NOT is_extra;

CREATE TABLE IF NOT EXISTS waste_logs (
  id bigserial PRIMARY KEY,
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  ts timestamptz NOT NULL,
  category text NOT NULL,
  kg numeric NOT NULL
);
CREATE INDEX IF NOT EXISTS waste_logs_biz_ts_idx ON waste_logs (business_id, ts);

CREATE TABLE IF NOT EXISTS oil_deposits (
  id bigserial PRIMARY KEY,
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  date date NOT NULL,
  liter numeric NOT NULL,
  grade text NOT NULL,
  price_per_l int NOT NULL,
  batch text NOT NULL,
  seal text
);

CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  number text NOT NULL,
  period text NOT NULL,
  plan_label text NOT NULL,
  plan_amount int NOT NULL,
  oil_deduction int NOT NULL DEFAULT 0,
  sla_credit int NOT NULL DEFAULT 0,
  total int NOT NULL,
  status text NOT NULL DEFAULT 'unpaid',
  due_date date,
  paid_at timestamptz
);

CREATE TABLE IF NOT EXISTS service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  type text NOT NULL,
  note text,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS team_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS team_invites_uq ON team_invites (business_id, lower(email));

CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  business text NOT NULL,
  wa text NOT NULL,
  kind text NOT NULL,
  message text,
  created_at timestamptz NOT NULL DEFAULT now()
);
`
