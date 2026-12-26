// Login by e-mail: a 6-digit code in a letter, no passwords (I-61).
//
// Guessing protection: a code lives 10 minutes and allows 5 tries; one address
// gets at most one code a minute and 10 codes in 24 hours.

import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export const CODE_MINUTES = 10;
export const MAX_ATTEMPTS = 5;
export const RESEND_SECONDS = 60;
export const MAX_CODES_PER_DAY = 10;

const DAY = 24 * 60 * 60 * 1000;

// Codes are stored hashed with a key that lives only in the memory of the
// running server. A restart makes unused codes invalid: the person asks for a
// new one. In return there is no extra secret to keep.
const KEY = randomBytes(32);
const hashCode = (email, code) => createHmac('sha256', KEY).update(`${email}\n${code}`).digest('hex');

const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

/**
 * Sends a new code. The answer is the same for known and unknown addresses,
 * so nobody can find out who uses the app.
 * @returns { ok: true, resendIn } | { ok: false, resendIn } in seconds, if it is too early
 * Throws if the letter could not be sent.
 */
export async function sendLoginCode(db, mailer, email, nowMs) {
  const now = new Date(nowMs);
  const dayAgo = new Date(nowMs - DAY);
  // Addresses are not kept longer than the limits need.
  await db.query('DELETE FROM login_codes WHERE window_start <= $1 AND expires_at <= $2', [dayAgo, now]);

  const code = newCode();
  const hash = hashCode(email, code);
  // One statement, so parallel requests cannot get around the limits.
  const saved = await db.query(
    `INSERT INTO login_codes AS c (email, code_hash, sent_at, expires_at, attempts, window_start, window_count)
     VALUES ($1, $2, $3, $4, 0, $3, 1)
     ON CONFLICT (email) DO UPDATE SET
       code_hash = excluded.code_hash, sent_at = excluded.sent_at,
       expires_at = excluded.expires_at, attempts = 0,
       window_start = CASE WHEN c.window_start <= $5 THEN excluded.window_start ELSE c.window_start END,
       window_count = CASE WHEN c.window_start <= $5 THEN 1 ELSE c.window_count + 1 END
     WHERE c.sent_at <= $6 AND (c.window_start <= $5 OR c.window_count < $7)
     RETURNING email`,
    [
      email, hash, now, new Date(nowMs + CODE_MINUTES * 60_000), dayAgo,
      new Date(nowMs - RESEND_SECONDS * 1000), MAX_CODES_PER_DAY,
    ],
  );
  if (!saved.rows[0]) {
    const { rows: [row] } = await db.query(
      'SELECT sent_at, window_start, window_count FROM login_codes WHERE email = $1',
      [email],
    );
    const minute = row ? new Date(row.sent_at).getTime() + RESEND_SECONDS * 1000 : nowMs;
    const day = row && row.window_count >= MAX_CODES_PER_DAY ? new Date(row.window_start).getTime() + DAY : 0;
    return { ok: false, resendIn: Math.max(1, Math.ceil((Math.max(minute, day) - nowMs) / 1000)) };
  }

  try {
    await mailer.sendCode(email, code);
  } catch (error) {
    // No letter, so no waiting: the person may press the button again at once.
    await db.query(
      'UPDATE login_codes SET code_hash = NULL, sent_at = $3 WHERE email = $1 AND code_hash = $2',
      [email, hash, new Date(nowMs - RESEND_SECONDS * 1000)],
    );
    throw error;
  }
  return { ok: true, resendIn: RESEND_SECONDS };
}

/** Checks a code. A right code works once. @returns true | false */
export async function checkLoginCode(db, email, code, nowMs) {
  // The try is counted before comparing, so parallel guesses are counted too.
  const { rows: [row] } = await db.query(
    `UPDATE login_codes SET attempts = attempts + 1
     WHERE email = $1 AND code_hash IS NOT NULL AND expires_at > $2 AND attempts < $3
     RETURNING code_hash`,
    [email, new Date(nowMs), MAX_ATTEMPTS],
  );
  if (!row) return false;
  const hash = hashCode(email, code);
  if (!timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(hash))) return false;
  const used = await db.query(
    'UPDATE login_codes SET code_hash = NULL WHERE email = $1 AND code_hash = $2 RETURNING email',
    [email, hash],
  );
  return Boolean(used.rows[0]);
}
