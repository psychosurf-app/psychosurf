import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clock, isDailyLimit } from './wait.js';

test('countdown looks like on the mockup', () => {
  assert.equal(clock(42), '0:42');
  assert.equal(clock(60), '1:00');
  assert.equal(clock(5), '0:05');
});

test('a wait over a minute is the daily limit', () => {
  assert.equal(isDailyLimit(60), false);
  assert.equal(isDailyLimit(3600), true);
});
