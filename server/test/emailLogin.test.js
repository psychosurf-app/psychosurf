import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { accessFor } from '../src/access.js';
import { codeMail, createMailer } from '../src/mailer.js';
import { testDb, serve } from './helpers.js';

const START = Date.UTC(2026, 11, 26, 12);
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

// Runs a test with its own database, a clock we can move and a fake mailbox.
async function withSite(fn, { mail = true, testerEmails = null } = {}) {
  const db = await testDb();
  const s = { db, now: START, letters: [], mailBroken: false };
  const mailer = mail && {
    sendCode: async (to, code) => {
      if (s.mailBroken) throw new Error('smtp down');
      s.letters.push({ to, code });
    },
  };
  const srv = await serve(createApp({ db, botToken: 'x', mailer: mailer || null, testerEmails, now: () => s.now }));
  s.call = async (method, path, body, cookie) => {
    const res = await fetch(`${srv.url}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    return { status: res.status, body: await res.json(), set, cookie: set?.split(';')[0] };
  };
  s.ask = (email) => s.call('POST', '/api/login/code', { email });
  s.check = (email, code) => s.call('POST', '/api/login/check', { email, code });
  s.agree = (cookie) => s.call('POST', '/api/consent', { terms: true, records: true }, cookie);
  s.last = () => s.letters.at(-1).code;
  s.login = async (email) => {
    assert.equal((await s.ask(email)).status, 200);
    return s.check(email, s.last());
  };
  try {
    await fn(s);
  } finally {
    srv.close();
    await db.close();
  }
}
const wrong = (code) => (code === '000000' ? '111111' : '000000');

test('code from the letter logs in, the cookie opens the diary', () =>
  withSite(async (s) => {
    const r = await s.login('  Liza@Mail.ru ');
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { ok: true, isNew: true });
    assert.equal(s.letters[0].to, 'liza@mail.ru');
    assert.match(r.set, /HttpOnly/i);
    assert.match(r.set, /Secure/i);
    assert.match(r.set, /SameSite=Lax/i);
    await s.agree(r.cookie);
    assert.equal((await s.call('GET', '/api/data', undefined, r.cookie)).status, 200);
    assert.equal((await s.call('GET', '/api/data')).status, 401);
    assert.equal((await s.call('GET', '/api/data', undefined, 'psychosurf_session=made-up')).status, 401);
  }));

test('same address on another device: same diary; another address: another one', () =>
  withSite(async (s) => {
    const phone = await s.login('liza@mail.ru');
    await s.agree(phone.cookie);
    await s.call('PUT', '/api/profile', { displayName: 'Лиза' }, phone.cookie);
    s.now += 2 * MINUTE;
    const laptop = await s.login('LIZA@mail.ru');
    assert.equal(laptop.body.isNew, false);
    assert.equal((await s.call('GET', '/api/me', undefined, laptop.cookie)).body.profile.displayName, 'Лиза');
    const yana = await s.login('yana@mail.ru');
    assert.equal((await s.call('GET', '/api/me', undefined, yana.cookie)).body.profile.displayName, '');
  }));

test('without both consents nothing is stored or shown', () =>
  withSite(async (s) => {
    const { cookie } = await s.login('a@mail.ru');
    assert.equal((await s.call('GET', '/api/me', undefined, cookie)).body.consent, false);
    assert.equal((await s.call('GET', '/api/data', undefined, cookie)).status, 403);
    assert.equal((await s.call('PUT', '/api/profile', { displayName: 'Я' }, cookie)).status, 403);
    assert.equal((await s.call('POST', '/api/consent', { terms: true }, cookie)).status, 400);
    assert.equal((await s.call('GET', '/api/data', undefined, cookie)).status, 403);
    assert.equal((await s.agree()).status, 401);
    assert.equal((await s.agree(cookie)).status, 200);
    assert.equal((await s.call('GET', '/api/me', undefined, cookie)).body.consent, true);
    assert.equal((await s.call('GET', '/api/data', undefined, cookie)).status, 200);
    const { rows: [u] } = await s.db.query('SELECT consent_at, consent_version FROM users');
    assert.equal(new Date(u.consent_at).getTime(), START);
    assert.ok(u.consent_version);
    // new version of the documents: asked again
    await s.db.query("UPDATE users SET consent_version = 'older'");
    assert.equal((await s.call('GET', '/api/data', undefined, cookie)).status, 403);
  }));

test('a code works once, and "123 456" with a space is fine', () =>
  withSite(async (s) => {
    await s.ask('a@mail.ru');
    const code = s.last();
    assert.equal((await s.check('a@mail.ru', `${code.slice(0, 3)} ${code.slice(3)}`)).status, 200);
    assert.equal((await s.check('a@mail.ru', code)).status, 400);
  }));

test('a code expires after 10 minutes', () =>
  withSite(async (s) => {
    await s.ask('a@mail.ru');
    s.now += 10 * MINUTE;
    assert.equal((await s.check('a@mail.ru', s.last())).status, 400);
  }));

test('after 5 wrong tries even the right code is refused, also when sent at once', () =>
  withSite(async (s) => {
    await s.ask('a@mail.ru');
    const code = s.last();
    await Promise.all(Array.from({ length: 5 }, () => s.check('a@mail.ru', wrong(code))));
    const r = await s.check('a@mail.ru', code);
    assert.equal(r.status, 400);
    assert.equal(r.cookie, undefined);
  }));

test("someone else's code does not fit", () =>
  withSite(async (s) => {
    await s.ask('a@mail.ru');
    await s.ask('b@mail.ru');
    const [a, b] = s.letters;
    if (a.code !== b.code) assert.equal((await s.check('b@mail.ru', a.code)).status, 400);
  }));

test('one code a minute, a new code replaces the old one', () =>
  withSite(async (s) => {
    const first = await s.ask('a@mail.ru');
    assert.equal(first.body.resendIn, 60);
    const old = s.last();
    s.now += 18_000;
    const early = await s.ask('a@mail.ru');
    assert.equal(early.status, 429);
    assert.equal(early.body.resendIn, 42);
    s.now += 42_000;
    assert.equal((await s.ask('a@mail.ru')).status, 200);
    if (old !== s.last()) assert.equal((await s.check('a@mail.ru', old)).status, 400);
    assert.equal((await s.check('a@mail.ru', s.last())).status, 200);
  }));

test('parallel requests still send one letter', () =>
  withSite(async (s) => {
    await Promise.all(Array.from({ length: 6 }, () => s.ask('a@mail.ru')));
    assert.equal(s.letters.length, 1);
  }));

test('10 codes a day for one address, next day again', () =>
  withSite(async (s) => {
    for (let i = 0; i < 10; i++) {
      assert.equal((await s.ask('a@mail.ru')).status, 200);
      s.now += 2 * MINUTE;
    }
    const r = await s.ask('a@mail.ru');
    assert.equal(r.status, 429);
    assert.ok(r.body.resendIn > 23 * 3600);
    s.now = START + DAY;
    assert.equal((await s.ask('a@mail.ru')).status, 200);
  }));

test('letter not sent: honest error, can try again at once', () =>
  withSite(async (s) => {
    s.mailBroken = true;
    const r = await s.ask('a@mail.ru');
    assert.equal(r.status, 502);
    assert.equal(r.body.error, 'mail_failed');
    s.mailBroken = false;
    assert.equal((await s.ask('a@mail.ru')).status, 200);
  }));

test('broken addresses and codes are refused', () =>
  withSite(async (s) => {
    for (const bad of ['', 'liza', 'a@b', 'a@mail.ru,b@mail.ru', 'a@mail.ru\nBcc: b@mail.ru', '<a@mail.ru>', null, { a: 1 }]) {
      assert.equal((await s.ask(bad)).status, 400, String(bad));
    }
    assert.equal(s.letters.length, 0);
    assert.equal((await s.check('a@mail.ru', '12')).status, 400);
    assert.equal((await s.call('POST', '/api/login/code')).status, 400);
  }));

test('logout ends the login on this device', () =>
  withSite(async (s) => {
    const { cookie } = await s.login('a@mail.ru');
    await s.call('POST', '/api/logout', undefined, cookie);
    assert.equal((await s.call('GET', '/api/me', undefined, cookie)).status, 401);
  }));

test('login lasts a year from the last visit', () =>
  withSite(async (s) => {
    const { cookie } = await s.login('a@mail.ru');
    s.now += 300 * DAY;
    const visit = await s.call('GET', '/api/me', undefined, cookie);
    assert.equal(visit.status, 200);
    assert.ok(visit.set); // the cookie in the browser is extended too
    s.now += 300 * DAY;
    assert.equal((await s.call('GET', '/api/me', undefined, cookie)).status, 200);
    s.now += 366 * DAY;
    assert.equal((await s.call('GET', '/api/me', undefined, cookie)).status, 401);
  }));

test('neither codes nor tokens are stored in the open; deleting a person ends logins', () =>
  withSite(async (s) => {
    await s.ask('a@mail.ru');
    const { rows: [c] } = await s.db.query('SELECT code_hash FROM login_codes');
    assert.ok(!c.code_hash.includes(s.last()));
    const { cookie } = await s.check('a@mail.ru', s.last());
    const { rows: [t] } = await s.db.query('SELECT token_hash FROM sessions');
    assert.notEqual(t.token_hash, cookie.split('=')[1]);
    await s.db.query('DELETE FROM users');
    assert.equal((await s.call('GET', '/api/me', undefined, cookie)).status, 401);
  }));

test('account: trial dates, subscription opens everything, cancel keeps the paid days', () =>
  withSite(async (s) => {
    const { cookie } = await s.login('a@mail.ru');
    await s.agree(cookie);
    await s.call('PUT', '/api/profile', { dailyStart: '2026-12-26' }, cookie);
    const account = async (today) => (await s.call('GET', `/api/account?today=${today}`, undefined, cookie)).body;
    assert.deepEqual(await account('2026-12-26'), {
      email: 'a@mail.ru', testersFree: false, subscription: null,
      trial: { min: '2027-01-08', max: '2027-01-24', needTrainings: 4, trainings: 0 },
    });
    assert.equal((await s.call('POST', '/api/subscription/cancel', undefined, cookie)).status, 404);

    s.now += 60 * DAY; // trial is over
    assert.equal((await account('2027-02-24')).trial, null);
    await s.db.query("INSERT INTO subscriptions (user_id, plan, paid_until) SELECT id, 'month', '2027-02-25' FROM users");
    assert.deepEqual((await account('2027-02-24')).subscription, { plan: 'month', paidUntil: '2027-02-25', autoRenew: true });
    assert.equal((await accessFor(s.db, (await s.db.query('SELECT id FROM users')).rows[0].id, '2027-02-25')).full, true);

    // cancelling works even without consent to new documents, and twice
    await s.db.query("UPDATE users SET consent_version = 'older'");
    assert.equal((await s.call('POST', '/api/subscription/cancel', undefined, cookie)).status, 200);
    assert.equal((await s.call('POST', '/api/subscription/cancel', undefined, cookie)).status, 200);
    assert.deepEqual((await account('2027-02-25')).subscription, { plan: 'month', paidUntil: '2027-02-25', autoRenew: false });
    assert.equal((await account('2027-02-26').catch(() => null))?.subscription ?? null, null);
    assert.equal((await accessFor(s.db, (await s.db.query('SELECT id FROM users')).rows[0].id, '2027-02-26')).full, false);
  }));

test("deleting the account removes everything of this person and nothing of others", () =>
  withSite(async (s) => {
    const a = await s.login('a@mail.ru');
    const b = await s.login('b@mail.ru');
    await s.agree(a.cookie);
    await s.call('PUT', '/api/diaries', [{ key: 'surf', code: 'surf', name: 'Сёрфинг', color: '#2f6fd8' }], a.cookie);
    assert.equal((await s.call('DELETE', '/api/account', {}, a.cookie)).status, 400);
    assert.equal((await s.call('DELETE', '/api/account', { confirm: true }, a.cookie)).status, 200);
    const count = async (t) => (await s.db.query(`SELECT count(*)::int AS n FROM ${t}`)).rows[0].n;
    assert.deepEqual([await count('users'), await count('sessions'), await count('login_codes'), await count('diaries')], [1, 1, 1, 0]);
    assert.equal((await s.call('GET', '/api/me', undefined, a.cookie)).status, 401);
    assert.equal((await s.call('GET', '/api/me', undefined, b.cookie)).status, 200);
    s.now += 2 * MINUTE;
    assert.equal((await s.login('a@mail.ru')).body.isNew, true);
  }));

test('mailbox not set up: the rest of the server works', () =>
  withSite(async (s) => {
    assert.equal(createMailer({}), null);
    assert.equal((await s.ask('a@mail.ru')).status, 503);
    assert.equal((await s.call('GET', '/api/health')).status, 200);
  }, { mail: false }));

test('closed test: only the listed addresses get a code', () =>
  withSite(async (s) => {
    const r = await s.ask('stranger@mail.ru');
    assert.equal(r.status, 403);
    assert.equal(r.body.error, 'closed_test');
    const { rows } = await s.db.query('SELECT 1 FROM login_codes');
    assert.equal(rows.length, 0); // nothing about strangers is kept
    assert.equal((await s.ask('Yana@mail.ru')).status, 200);
  }, { testerEmails: ['yana@mail.ru'] }));

test('the letter holds the code', () => {
  const mail = codeMail('012345');
  assert.match(mail.subject, /012 345/);
  assert.match(mail.text, /012 345/);
});
