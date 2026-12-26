// Which trainings get a date under the diary chart (V-60, Yana's test G-35).
//
// Up to 6 trainings: a date under every point (they fit on a phone).
// More: dates at an even step, first and last always; points without a date
// get a small tick on the axis, so no point looks lost.
// The last date never sits closer than one step to the one before it,
// otherwise the two labels overlap.

export const MAX_DATE_LABELS = 6;

export function axisLabelIndexes(n) {
  if (n <= MAX_DATE_LABELS) return [...Array(n).keys()];
  const step = Math.ceil((n - 1) / (MAX_DATE_LABELS - 1));
  const idx = [];
  for (let i = 0; i < n - 1; i += step) idx.push(i);
  if (n - 1 - idx.at(-1) < step) idx.pop();
  idx.push(n - 1);
  return idx;
}

// What "up" and "down" mean, for the chart mode (I-65 item 2). Same in the diary and the comparison.
export const AXIS_WORDS = {
  emotions: { up: 'хорошо', down: 'непросто' },
  motivation: { up: 'тянет', down: 'не тянет' },
  both: { up: 'в плюс', down: 'в минус' },
};
