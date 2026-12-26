-- Login by e-mail with a code, for the site psychosurf.ru (V-65, I-61).

-- A person can now also be known by e-mail (provider_user_id = the address).
ALTER TABLE auth_identities DROP CONSTRAINT auth_identities_provider_check;
ALTER TABLE auth_identities ADD CONSTRAINT auth_identities_provider_check
  CHECK (provider IN ('telegram', 'email'));

-- The latest code of each address. One row per address: a new code replaces
-- the old one. Old rows are deleted by the server (emailLogin.js).
CREATE TABLE login_codes (
  email         text        PRIMARY KEY,
  code_hash     text,                                   -- null = no working code
  sent_at       timestamptz NOT NULL,
  expires_at    timestamptz NOT NULL,
  attempts      integer     NOT NULL DEFAULT 0,         -- wrong and right tries of this code
  window_start  timestamptz NOT NULL,                   -- start of the 24 hours for the daily limit
  window_count  integer     NOT NULL DEFAULT 1          -- codes sent in these 24 hours
);

-- Devices where the person is logged in. The browser keeps the token in a
-- cookie; here is only its hash, so a leaked table cannot be used to log in.
CREATE TABLE sessions (
  token_hash  text        PRIMARY KEY,
  user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);
