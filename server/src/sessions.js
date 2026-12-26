// "Stay logged in": a random token in a cookie, its hash in the database.
// The cookie is HttpOnly (page scripts cannot read it), Secure (HTTPS only)
// and SameSite=Lax (other sites cannot send changes in the person's name).

import { createHash, randomBytes } from 'node:crypto';

export const COOKIE = 'psychosurf_session';
const DAY = 24 * 60 * 60 * 1000;
export const SESSION_DAYS = 365;
const RENEW_BELOW_DAYS = SESSION_DAYS - 7; // a visit extends the login, at most once a week

const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const expiry = (nowMs) => new Date(nowMs + SESSION_DAYS * DAY);
const cookieOptions = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' };

function setCookie(res, token) {
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_DAYS * DAY });
}

function readToken(req) {
  for (const part of (req.get('cookie') ?? '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === COOKIE) return part.slice(at + 1).trim();
  }
  return null;
}

export async function startSession(db, res, userId, nowMs) {
  const token = randomBytes(32).toString('base64url');
  await db.query('DELETE FROM sessions WHERE expires_at <= $1', [new Date(nowMs)]);
  await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
    hashToken(token), userId, expiry(nowMs),
  ]);
  setCookie(res, token);
}

/** @returns our user id, or null if the person is not logged in */
export async function sessionUser(db, req, res, nowMs) {
  const token = readToken(req);
  if (!token) return null;
  const hash = hashToken(token);
  const { rows: [row] } = await db.query(
    'SELECT user_id, expires_at FROM sessions WHERE token_hash = $1 AND expires_at > $2',
    [hash, new Date(nowMs)],
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() - nowMs < RENEW_BELOW_DAYS * DAY) {
    await db.query('UPDATE sessions SET expires_at = $2 WHERE token_hash = $1', [hash, expiry(nowMs)]);
    setCookie(res, token);
  }
  return row.user_id;
}

export async function endSession(db, req, res) {
  const token = readToken(req);
  if (token) await db.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  res.clearCookie(COOKIE, cookieOptions);
}
