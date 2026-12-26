-- Paid subscription (I-66, V-68). One row per person, written by the payment step (Z-1).
CREATE TABLE subscriptions (
  user_id       uuid        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  plan          text        NOT NULL CHECK (plan IN ('month', 'year')),
  paid_until    date        NOT NULL,                   -- the last day that is paid for
  auto_renew    boolean     NOT NULL DEFAULT true,      -- false = no more charges
  created_at    timestamptz NOT NULL DEFAULT now(),
  cancelled_at  timestamptz                             -- when the person cancelled (law of 2026-03-01, V-63)
);
