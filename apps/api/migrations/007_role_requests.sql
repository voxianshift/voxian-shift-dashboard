CREATE TABLE IF NOT EXISTS role_requests (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  role_title text NOT NULL CHECK (char_length(trim(role_title)) BETWEEN 1 AND 160),
  email text NOT NULL CHECK (char_length(email) BETWEEN 1 AND 254),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS role_requests_role_email_idx
  ON role_requests (lower(role_title), lower(email));
