// Consent to the documents and to storing diary records (Z-12, I-61).
// Without it the server keeps nothing but the login itself.

// Change it when the documents change in a way that needs a new consent:
// everyone is asked again at the next start.
export const DOCS_VERSION = 'draft-2026-12';

export async function hasConsent(db, userId) {
  const { rows: [u] } = await db.query(
    'SELECT consent_at IS NOT NULL AND consent_version = $2 AS ok FROM users WHERE id = $1',
    [userId, DOCS_VERSION],
  );
  return Boolean(u?.ok);
}

export async function saveConsent(db, userId, nowMs) {
  await db.query('UPDATE users SET consent_at = $2, consent_version = $3 WHERE id = $1', [
    userId, new Date(nowMs), DOCS_VERSION,
  ]);
}
