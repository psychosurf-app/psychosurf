import { test } from 'node:test';
import assert from 'node:assert/strict';
import { axisLabelIndexes, MAX_DATE_LABELS } from './axis.js';

test('V-60: 5 trainings -> a date under each of them (Yana\'s case)', () => {
  assert.deepEqual(axisLabelIndexes(5), [0, 1, 2, 3, 4]);
});

test('up to 6 trainings: every date', () => {
  for (let n = 1; n <= 6; n++) assert.equal(axisLabelIndexes(n).length, n);
});

test('more trainings: first and last, even step, never more than 6, no squeezed last pair', () => {
  for (let n = 7; n <= 120; n++) {
    const idx = axisLabelIndexes(n);
    assert.equal(idx[0], 0, `n=${n}`);
    assert.equal(idx.at(-1), n - 1, `n=${n}`);
    assert.ok(idx.length <= MAX_DATE_LABELS, `n=${n}: ${idx}`);
    const step = idx[1] - idx[0];
    for (let k = 1; k < idx.length; k++) assert.ok(idx[k] - idx[k - 1] >= step, `n=${n}: ${idx}`);
  }
  assert.deepEqual(axisLabelIndexes(10), [0, 2, 4, 6, 9]);
});
