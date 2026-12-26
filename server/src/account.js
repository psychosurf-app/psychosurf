// The person's account: subscription and deletion (I-66).

import { accessState, trialDates } from './access.js';

/** Everything the settings and the subscription screen show. */
export async function accountInfo(db, userId, today, { testersFree }) {
  const { rows: [r] } = await db.query(
    `SELECT (SELECT provider_user_id FROM auth_identities a WHERE a.user_id = u.id AND provider = 'email') AS email,
            to_char(u.daily_start, 'YYYY-MM-DD') AS first_day,
            (SELECT count(*)::int FROM entries e WHERE e.user_id = u.id) AS trainings,
            s.plan, to_char(s.paid_until, 'YYYY-MM-DD') AS paid_until, s.auto_renew
     FROM users u LEFT JOIN subscriptions s ON s.user_id = u.id WHERE u.id = $1`,
    [userId],
  );
  const subscribed = r.paid_until !== null && r.paid_until >= today;
  const { trial } = accessState({ firstDay: r.first_day, today, trainings: r.trainings, subscribed });
  return {
    email: r.email,
    testersFree,
    trial: trial ? { ...trialDates(r.first_day ?? today), trainings: r.trainings } : null,
    subscription: subscribed ? { plan: r.plan, paidUntil: r.paid_until, autoRenew: r.auto_renew } : null,
  };
}

/** No more charges from this moment; what is paid stays open. Safe to call twice. */
export async function cancelSubscription(db, userId, nowMs) {
  const { rows } = await db.query(
    `UPDATE subscriptions SET auto_renew = false, cancelled_at = COALESCE(cancelled_at, $2)
     WHERE user_id = $1 RETURNING user_id`,
    [userId, new Date(nowMs)],
  );
  return rows.length > 0;
}

/** Deletes the person and everything of theirs, also the row with their last login code. */
export async function deleteAccount(db, userId) {
  await db.query(
    `DELETE FROM login_codes WHERE email IN
       (SELECT provider_user_id FROM auth_identities WHERE user_id = $1 AND provider = 'email')`,
    [userId],
  );
  await db.query('DELETE FROM users WHERE id = $1', [userId]);
}
