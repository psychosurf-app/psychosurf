import { test } from 'node:test';
import assert from 'node:assert/strict';
import { subscriptionStatus } from './subscriptionText.js';

const base = { testersFree: false, trial: null, subscription: null };
const trial = { min: '2027-01-08', max: '2027-01-24', needTrainings: 4 };

test('active: next charge and a cancel button; cancelled: open till the paid day', () => {
  const on = subscriptionStatus({ ...base, subscription: { plan: 'month', paidUntil: '2027-01-26', autoRenew: true } }, '2027-01-01');
  assert.match(on.text, /199 ₽ в месяц\. Следующее списание — 26 января/);
  assert.equal(on.canCancel, true);
  const off = subscriptionStatus({ ...base, subscription: { plan: 'year', paidUntil: '2027-01-26', autoRenew: false } }, '2027-01-01');
  assert.match(off.text, /больше не будет.*до 26 января/);
  assert.ok(!off.canCancel);
});

test('trial says the right day', () => {
  const at = (trainings, today) => subscriptionStatus({ ...base, trial: { ...trial, trainings } }, today).text;
  assert.match(at(4, '2027-01-02'), /^Всё открыто до 8 января/);
  assert.match(at(1, '2027-01-02'), /минимум до 8 января.*не дольше 24 января/);
  assert.match(at(1, '2027-01-10'), /пока не запишешь 4 тренировки.*24 января/);
});

test('closed test and no subscription', () => {
  assert.equal(subscriptionStatus({ ...base, testersFree: true, trial: { ...trial, trainings: 0 } }, '2027-01-02').title, 'Закрытый тест');
  assert.equal(subscriptionStatus(base, '2027-03-01').title, 'Подписки нет');
});
