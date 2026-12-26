// The HTTP part of the server. createApp() gets its database from outside,
// so tests can give it an in-memory one and production a real PostgreSQL.

import express from 'express';
import { requireUser } from './auth.js';
import { findOrCreateUser, getProfile } from './users.js';
import { sendLoginCode, checkLoginCode } from './emailLogin.js';
import { startSession, endSession } from './sessions.js';
import { hasConsent, saveConsent } from './consent.js';
import { accountInfo, cancelSubscription, deleteAccount } from './account.js';
import * as data from './data.js';
import { BadRequest, profileInput, diariesInput, entryInput, entryId, todayInput, adviceIdsInput, emailInput, codeInput } from './validate.js';
import { accessFor, daysBetween } from './access.js';
import { advicePieces, dailyCard } from './pool.js';

// botToken: token of @psychosurf_bot, from .env (never in the code).
// allowedOrigins: addresses of the app allowed to call the server from a
//   browser (CORS), e.g. https://psychosurf-app.github.io
// pool: Yana's texts (pool.js), null if not loaded yet.
// mailer: sends letters with login codes (mailer.js), null if not set up yet.
// testerEmails: closed test, only these addresses may log in on the site; null = everyone.
// testersFree: closed test, everything open for everyone (R-23).
// now: clock, replaced in tests.
export function createApp({ db, botToken, allowedOrigins = [], pool = null, mailer = null, testerEmails = null, testersFree = false, now = Date.now }) {
  const app = express();
  app.disable('x-powered-by');

  // The app lives at another address than the server, so the browser asks
  // first whether it may call. Only our own app addresses get a yes.
  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && allowedOrigins.includes(origin)) {
      res.set({
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, PUT, DELETE',
        'Access-Control-Allow-Headers': 'authorization, content-type',
        'Access-Control-Max-Age': '600',
        Vary: 'Origin',
      });
    }
    if (req.method === 'OPTIONS') return res.sendStatus(origin && allowedOrigins.includes(origin) ? 204 : 403);
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  // Is the server alive and can it reach the database? Used by the hosting
  // and by us after every deploy.
  app.get('/api/health', async (req, res) => {
    try {
      await db.query('SELECT 1');
      res.json({ ok: true, db: true });
    } catch {
      res.status(503).json({ ok: false, db: false });
    }
  });

  // Login by e-mail, step 1: send a code (I-61).
  app.post('/api/login/code', async (req, res) => {
    const email = emailInput(req.body?.email);
    if (testerEmails && !testerEmails.includes(email)) return res.status(403).json({ error: 'closed_test' });
    if (!mailer) return res.status(503).json({ error: 'mail_not_set_up' });
    let result;
    try {
      result = await sendLoginCode(db, mailer, email, now());
    } catch (error) {
      console.error(`login code not sent: ${error.code ?? error.name}`); // no address in the log
      return res.status(502).json({ error: 'mail_failed' });
    }
    if (!result.ok) return res.status(429).json({ error: 'too_early', resendIn: result.resendIn });
    res.json({ ok: true, resendIn: result.resendIn });
  });

  // Step 2: check the code. A right one logs the person in on this device.
  app.post('/api/login/check', async (req, res) => {
    const email = emailInput(req.body?.email);
    const code = codeInput(req.body?.code);
    if (!(await checkLoginCode(db, email, code, now()))) return res.status(400).json({ error: 'wrong_code' });
    const user = await findOrCreateUser(db, 'email', email);
    await startSession(db, res, user.id, now());
    res.json({ ok: true, isNew: user.created });
  });

  app.post('/api/logout', async (req, res) => {
    await endSession(db, req, res);
    res.json({ ok: true });
  });

  // Everything below needs a logged-in person.
  app.use('/api', requireUser({ db, botToken, now }));

  // Who am I: our user id is never sent, only what the screens need.
  app.get('/api/me', async (req, res) => {
    res.json({
      isNew: req.isNewUser,
      consent: await hasConsent(db, req.userId),
      profile: await getProfile(db, req.userId),
    });
  });

  // Both boxes of the consent screen must be ticked (I-61).
  app.post('/api/consent', async (req, res) => {
    if (req.body?.terms !== true || req.body?.records !== true) {
      return res.status(400).json({ error: 'both_needed' });
    }
    await saveConsent(db, req.userId, now());
    res.json({ ok: true });
  });

  // Account (I-66). Before the consent check on purpose: cancelling and
  // deleting must work even if the person does not agree to new documents.
  app.get('/api/account', async (req, res) => {
    const today = todayInput(req.query.today, now());
    res.json(await accountInfo(db, req.userId, today, { testersFree }));
  });

  app.post('/api/subscription/cancel', async (req, res) => {
    if (!(await cancelSubscription(db, req.userId, now()))) return res.status(404).json({ error: 'no_subscription' });
    res.json({ ok: true });
  });

  app.delete('/api/account', async (req, res) => {
    if (req.body?.confirm !== true) return res.status(400).json({ error: 'confirm_needed' });
    await deleteAccount(db, req.userId);
    await endSession(db, req, res);
    res.json({ ok: true });
  });

  // On the site nothing below works without consent. (The Telegram test build
  // has no consent screen and will be switched off.)
  app.use('/api', async (req, res, next) => {
    if (req.fromSite && !(await hasConsent(db, req.userId))) {
      return res.status(403).json({ error: 'consent_needed' });
    }
    next();
  });

  // Diary data, same shapes as the app's storage adapter (R-33).
  app.get('/api/data', async (req, res) => {
    res.json(await data.loadAll(db, req.userId));
  });

  app.put('/api/profile', async (req, res) => {
    await data.saveProfile(db, req.userId, profileInput(req.body));
    res.json({ ok: true });
  });

  app.put('/api/diaries', async (req, res) => {
    await data.saveDiaries(db, req.userId, diariesInput(req.body));
    res.json({ ok: true });
  });

  app.put('/api/entries/:id', async (req, res) => {
    const ok = await data.saveEntry(db, req.userId, entryInput(req.params.id, req.body));
    if (!ok) return res.status(409).json({ error: 'unknown_diary_or_id' });
    res.json({ ok: true });
  });

  app.delete('/api/entries/:id', async (req, res) => {
    await data.deleteEntry(db, req.userId, entryId(req.params.id));
    res.json({ ok: true });
  });

  // Texts of one advice. The app picks the pieces itself (ids only, R-38) and
  // asks for them here; the server sends only what is open for this person.
  // today: the person's own date (their midnight decides, R-40).
  app.get('/api/advice', async (req, res) => {
    if (!pool) return res.status(503).json({ error: 'no_pool' });
    const today = todayInput(req.query.today, now());
    const ids = adviceIdsInput(req.query.ids);
    const ending = req.query.ending ? adviceIdsInput(req.query.ending)[0] : null;
    const access = await accessFor(db, req.userId, today, { testersFree });
    res.json(advicePieces(pool, ids, ending, access.full));
  });

  // Today's "Приём дня" card, or locked (R-40, V-47).
  app.get('/api/daily', async (req, res) => {
    if (!pool) return res.status(503).json({ error: 'no_pool' });
    const today = todayInput(req.query.today, now());
    const access = await accessFor(db, req.userId, today, { testersFree });
    if (!access.full) return res.json({ locked: true });
    const profile = await getProfile(db, req.userId);
    const { id, card } = dailyCard(pool, profile.dailyStart, today, daysBetween);
    res.json({ locked: false, id, card, opened: profile.dailyOpened === today });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

  // Never show error details to the user; they go to the server log.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error instanceof BadRequest) return res.status(400).json({ error: 'bad_request', why: error.message });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'bad_json' });
    console.error(error);
    res.status(500).json({ error: 'server_error' });
  });

  return app;
}
