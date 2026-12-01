import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trainingXs, trainingAxisLabels, sportSpan } from './byTraining.js';

test('lines start at the left with the 1st training; the shorter one ends earlier', () => {
  assert.deepEqual(trainingXs(3, 5), [0, 0.25, 0.5]);
  assert.deepEqual(trainingXs(5, 5), [0, 0.25, 0.5, 0.75, 1]);
  assert.deepEqual(trainingXs(1, 1), [0.5]);
});

test('axis labels like the mockup G-33: 1-я, 9-я, 24-я тренировка', () => {
  assert.deepEqual(
    trainingAxisLabels([24, 9]).map((l) => l.text),
    ['1-я', '9-я', '24-я тренировка'],
  );
  // 23-я is too close to 24-я and is left out
  assert.deepEqual(trainingAxisLabels([24, 23]).map((l) => l.text), ['1-я', '24-я тренировка']);
  assert.deepEqual(trainingAxisLabels([1]).map((l) => l.text), ['1-я тренировка']);
});

test('dates under the sport name in "Всё время"', () => {
  const e = (d) => ({ trainingDate: d });
  assert.equal(sportSpan([e('2026-11-22'), e('2026-12-01')], '2026-12-05'), '9 тренировок · 22 ноября — 1 декабря'.replace('9', '2').replace('тренировок', 'тренировки'));
  assert.equal(sportSpan([e('2026-09-02'), e('2026-12-01')], '2026-12-01'), '2 тренировки · с 2 сентября');
  assert.equal(sportSpan([e('2026-11-05')], '2026-12-01'), '1 тренировка · 5 ноября');
});
