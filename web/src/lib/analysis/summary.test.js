import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diarySummary } from './diary.js';
import { compareSummary } from './compare.js';
import { parsePeriod } from '../savedPeriod.js';
import { currentColor, DIARY_COLORS } from '../../data/sports.js';

// '+' good, '-' hard, '0' nothing; motivation per training: '>' forward, 'x' not.
const make = (emo, mot, start = 1) =>
  [...emo].map((c, i) => ({
    id: `${emo}${i}`,
    trainingDate: `2026-11-${String(start + i).padStart(2, '0')}`,
    createdAt: i,
    tone: { '+': 'good', '-': 'hard', 0: 'numb' }[c],
    motivation: mot[i] === '>' ? 'forward' : 'not_forward',
    emotions: [],
    motivationOptions: [],
  }));
const diaryIds = (emo, mot) => {
  const list = make(emo, mot);
  return diarySummary(list, list).map((p) => p.id);
};
const row = (key, list) => ({ diary: { key, name: key }, list });

test("Yana's wakesurf example: D-13 + D-7 + D-9 (V-67)", () => {
  assert.deepEqual(diaryIds('+++-+-+--', '>>>>>>>>>'), ['D-13', 'D-7', 'D-9']);
});

test('D-13 takes the place of D-1, but not of D-2; all good stays D-1', () => {
  assert.deepEqual(diaryIds('++-', '>>>'), ['D-13']);
  assert.deepEqual(diaryIds('--+', '>>>'), ['D-2']);
  assert.deepEqual(diaryIds('+++', '>>>'), ['D-1']);
  assert.deepEqual(diaryIds('+0', '>>'), ['D-1']); // "nothing" is not a minus
  assert.deepEqual(diaryIds('++-', '>x>'), []); // no bag with half, motivation not steady
});

test('A-10 speaks for the sport instead of A-7, the leader is another sport (V-67)', () => {
  const wake = row('Вейк', make('+++-+-+--', '>>>>>>>>>'));
  const gym = row('Зал', make('++++', '>>x>'));
  assert.deepEqual(compareSummary([wake, gym], 2).map((p) => p.id), ['A-10', 'A-1']);
});

test('A-3 is more exact than A-10 when emotions are more often in minus', () => {
  const wake = row('Вейк', make('--+', '>>>'));
  const gym = row('Зал', make('++', '>>'));
  assert.deepEqual(compareSummary([wake, gym], 2).map((p) => p.id), ['A-3', 'A-1']);
});

test('remembered period: valid ones come back, broken ones give 30 days (I-62)', () => {
  const custom = { type: 'custom', from: '2026-11-01', to: '2026-11-20' };
  assert.deepEqual(parsePeriod(JSON.stringify(custom)), custom);
  assert.deepEqual(parsePeriod('{"type":"all"}', { allTime: true }), { type: 'all' });
  for (const bad of [null, '', '{', '{"type":"month"}', '{"type":"all"}', '{"type":"custom","from":"2026-12-01","to":"2026-11-01"}']) {
    assert.deepEqual(parsePeriod(bad), { type: 'd30' });
  }
});

test('old diary colors turn into the new palette, new ones stay (I-64)', () => {
  assert.equal(currentColor('#076a65'), DIARY_COLORS[0]);
  assert.equal(currentColor('#4f8a3a'), DIARY_COLORS[0]);
  for (const c of DIARY_COLORS) assert.equal(currentColor(c), c);
});
