// Middleware: who is making the request. On success req.userId is our own
// user id (not an e-mail and not a Telegram id, R-29).
//
// Two ways in: the login cookie of the site (sessions.js) and, while the
// Telegram test build is alive, Telegram's signed initData.

import { verifyInitData } from './telegramAuth.js';
import { findOrCreateUser } from './users.js';
import { sessionUser } from './sessions.js';

export function requireUser({ db, botToken, now }) {
  return async (req, res, next) => {
    const header = req.get('authorization') ?? '';
    if (header.startsWith('tma ')) {
      const auth = verifyInitData(header.slice(4), botToken, { now: now() });
      if (!auth) return res.status(401).json({ error: 'unauthorized' });
      const user = await findOrCreateUser(db, 'telegram', auth.telegramId);
      req.userId = user.id;
      req.isNewUser = user.created;
      return next();
    }
    req.userId = await sessionUser(db, req, res, now());
    if (!req.userId) return res.status(401).json({ error: 'unauthorized' });
    req.fromSite = true;
    req.isNewUser = false; // a new person of the site is told so by /api/login/check
    next();
  };
}
