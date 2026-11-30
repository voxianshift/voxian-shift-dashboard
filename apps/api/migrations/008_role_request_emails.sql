ALTER TABLE role_requests
  ADD COLUMN IF NOT EXISTS email_batch_id uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS emails_accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS team_email_accepted_at timestamptz;
