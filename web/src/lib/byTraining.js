// Comparison "По тренировкам" (I-58, mockup G-33): every sport's line starts
// at the left with its own 1st training, so sports done at different times
// lie on top of each other. The axis is the training number.

import { longDate } from './period.js';
import { countText } from './format.js';

// x of each point (0..1) when lines go by training number, for a series of
// `count` points on an axis of `max` trainings.
export function trainingXs(count, max) {
  if (max <= 1) return Array(count).fill(0.5);
  return Array.from({ length: count }, (_, i) => i / (max - 1));
}

// Labels under the axis: 1st, where shorter sports end, and the last one
// ("24-я тренировка"). Labels closer than `minGap` (share of the width) to the
// one before are left out, the last one always stays.
export function trainingAxisLabels(counts, minGap = 0.18) {
  const max = Math.max(0, ...counts);
  if (max === 0) return [];
  if (max === 1) return [{ at: 0.5, text: '1-я тренировка' }];
  const xOf = (n) => (n - 1) / (max - 1);
  const marks = [...new Set([1, ...counts.filter((n) => n > 1 && n < max)])].sort((a, b) => a - b);
  const out = [];
  for (const n of marks) {
    if (out.length && xOf(n) - out.at(-1).at < minGap) continue;
    if (1 - xOf(n) < minGap) continue;
    out.push({ at: xOf(n), text: `${n}-я` });
  }
  out.push({ at: 1, text: `${max}-я тренировка` });
  return out;
}

const TRAININGS = ['тренировка', 'тренировки', 'тренировок'];

// Under the sport name in "Всё время": "9 тренировок · 22 ноября — 1 декабря",
// or "24 тренировки · с 2 сентября" when the sport goes on till today.
export function sportSpan(list, today) {
  if (list.length === 0) return null;
  const first = list[0].trainingDate;
  const last = list.at(-1).trainingDate;
  const count = countText(list.length, TRAININGS);
  if (first === last) return `${count} · ${longDate(first)}`;
  if (last === today) return `${count} · с ${longDate(first)}`;
  return `${count} · ${longDate(first)} — ${longDate(last)}`;
}
