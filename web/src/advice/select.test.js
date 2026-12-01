// Run: npm test (inside web/). Uses Node's built-in test runner, no extra packages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectAdvice } from './select.js';
import { EMOTION_GROUPS, MOTIVATION_GROUPS } from './catalog.js';

const entry = (over) => ({
  tone: 'good',
  emotions: [],
  motivation: 'forward',
  motivationOptions: ['Сл-43'], // Интерес
  ...over,
});

// Plays N trainings in a row, each seeing the picks of the earlier ones.
function play(entries, sportGroup = 'water') {
  const history = [];
  for (const e of entries) history.push(selectAdvice(e, sportGroup, history));
  return history;
}

test('every dictionary emotion and motivation belongs to exactly one group', () => {
  const emo = EMOTION_GROUPS.flatMap((g) => g.options);
  const mot = MOTIVATION_GROUPS.flatMap((g) => g.options);
  assert.equal(new Set(emo).size, emo.length);
  assert.equal(new Set(mot).size, mot.length);
  assert.equal(emo.length, 39); // Сл-1 … Сл-39
  assert.equal(mot.length, 19); // Сл-41 … Сл-59
});

test('one good group: base variant first, then extras, then again from base', () => {
  const lift = entry({ emotions: ['Сл-1'] }); // Отличное настроение -> Подъём
  const picks = play(Array(6).fill(lift)).map((p) => p.advices[0].part12);
  assert.deepEqual(picks, ['С-11', 'С-11.2', 'С-11.3', 'С-11.4', 'С-11.5', 'С-11']);
});

test('part 3 rotates on its own circle', () => {
  const picks = play(Array(3).fill(entry({ emotions: ['Сл-1'] }))).map((p) => p.part3);
  assert.deepEqual(picks, ['С-14', 'С-14.2', 'С-14.3']);
});

test('group with more marked emotions wins over importance order', () => {
  // Гордость (rank 7) x1, Покой (rank 9) x2 -> Покой
  const p = selectAdvice(entry({ emotions: ['Сл-3', 'Сл-12', 'Сл-13'] }), 'water');
  assert.equal(p.advices[0].group, 'calm');
});

test('tie inside a tone: importance first, then alternate', () => {
  // Гордость x1 + Подъём x1 -> Гордость, next time Подъём
  const e = entry({ emotions: ['Сл-3', 'Сл-1'] });
  const groups = play([e, e, e]).map((p) => p.advices[0].group);
  assert.deepEqual(groups, ['pride', 'lift', 'pride']);
});

test('equal good and hard: two advices, hard first', () => {
  const p = selectAdvice(entry({ tone: 'hard', emotions: ['Сл-1', 'Сл-18'] }), 'water');
  assert.deepEqual(p.advices.map((a) => a.tone), ['hard', 'good']);
  assert.equal(p.lineType, 'tie');
  assert.ok(p.part3); // shared part 3
});

test('more hard than good: one advice about hard', () => {
  const p = selectAdvice(
    entry({ tone: 'hard', emotions: ['Сл-18', 'Сл-19', 'Сл-1'], motivation: 'forward' }),
    'water',
  );
  assert.equal(p.advices.length, 1);
  assert.equal(p.advices[0].group, 'tired');
  assert.equal(p.bag, 'paddling');
});

test('С-27: good wins with something hard, but never twice in a row', () => {
  const e = entry({ emotions: ['Сл-1', 'Сл-2', 'Сл-18'] });
  const specials = play([e, e, e]).map((p) => p.advices[0].special);
  assert.deepEqual(specials, ['С-27', null, 'С-27']);
});

test('special case replaces assembly and fixes its bag', () => {
  // Страх + Цель -> С-23, bag "Гребу к волне", no separate part 3
  const p = selectAdvice(
    entry({ tone: 'hard', emotions: ['Сл-30'], motivationOptions: ['Сл-47'] }),
    'gym',
  );
  assert.equal(p.advices[0].special, 'С-23');
  assert.equal(p.part3, null);
  assert.equal(p.bag, 'paddling');
  assert.equal(p.ending, 'С-2');
});

test('note words add +1 inside the winning tone but do not flip it', () => {
  const base = entry({ emotions: ['Сл-3', 'Сл-1'] }); // tie pride/lift -> pride
  assert.equal(selectAdvice(base, 'water', [], ['Сл-2']).advices[0].group, 'lift');
  // a hard note word alone does not turn good into two advices
  const p = selectAdvice(entry({ emotions: ['Сл-1'] }), 'water', [], ['Сл-18', 'Сл-19']);
  assert.equal(p.advices.length, 1);
  assert.equal(p.advices[0].tone, 'good');
});

test('"really nothing" gives no advice', () => {
  assert.equal(selectAdvice(entry({ tone: 'numb', emotions: [] }), 'water'), null);
});

test('intro line uses the accusative case', async () => {
  const { listEmotions } = await import('./view.js');
  assert.equal(listEmotions(['Сл-24', 'Сл-25']), 'апатию и опустошённость');
  assert.equal(listEmotions(['Сл-1', 'Сл-2', 'Сл-35']), 'отличное настроение, эйфорию и агрессию');
  // all marked emotions, no "и ещё N" (V-46)
  assert.equal(listEmotions(['Сл-1', 'Сл-2', 'Сл-6', 'Сл-7']), 'отличное настроение, эйфорию, азарт и заряженность');
});

test('motivation tie follows Yana\'s order (V-48)', () => {
  // Тянет: Интерес x1 + Долг x1 -> Долг
  const p = selectAdvice(entry({ emotions: ['Сл-1'], motivationOptions: ['Сл-43', 'Сл-49'] }), 'water');
  assert.equal(p.motivationGroup, 'duty');
  // Не тянет: Скука x1 + Через не хочу x1 -> Через не хочу
  const q = selectAdvice(
    entry({ emotions: ['Сл-1'], motivation: 'not_forward', motivationOptions: ['Сл-50', 'Сл-52'] }),
    'water',
  );
  assert.equal(q.motivationGroup, 'reluctant');
});

test('Долг has its new variants (С-16.2 — С-16.5); after a full circle of parts 1-2 it shifts', () => {
  const e = entry({ emotions: ['Сл-1'], motivationOptions: ['Сл-49'] });
  const picks = play(Array(6).fill(e)).map((p) => p.part3);
  assert.deepEqual(picks, ['С-16', 'С-16.2', 'С-16.3', 'С-16.4', 'С-16.5', 'С-16.2']);
});

test('advice no longer carries "Приём дня" (R-38 item 7)', () => {
  const p = selectAdvice(entry({ emotions: ['Сл-1'] }), 'water');
  assert.equal('tip' in p, false);
  assert.equal(p.slots.includes('tip'), false);
});

test('line above part 3 (I-51)', async () => {
  const { motivationLine } = await import('./view.js');
  const one = entry({ emotions: ['Сл-1'], motivation: 'not_forward', motivationOptions: ['Сл-56', 'Сл-57'] });
  assert.equal(
    motivationLine(one, selectAdvice(one, 'water')),
    'Про мотивацию ты отметил «Желание бросить» и «' +
      (await import('../data/options.js')).OPTION_BY_CODE['Сл-57'].label +
      '». Такой настрой мы называем «Хочу бросить».',
  );
  // tie of two groups: Yana's line with both groups and the reason (V-54)
  const tie = entry({ emotions: ['Сл-1'], motivationOptions: ['Сл-43', 'Сл-49'] });
  assert.equal(
    motivationLine(tie, selectAdvice(tie, 'water')),
    'Сегодня твои отметки про мотивацию — «Интерес» и «Обязан продолжать ради цели» — поровну разделились между двумя настроями: «Долг» и «Интерес». Поговорим про «Долг»: этот настрой сильнее всего влияет на то, с каким чувством ты придёшь на следующую тренировку.',
  );
});

test('every variant id in the catalog exists in the pool, if the pool is here', async () => {
  const { POOL } = await import('./pool.js').catch(() => ({ POOL: null }));
  if (!POOL) return;
  const { EMOTION_GROUPS: E, MOTIVATION_GROUPS: M, ENDING_VARIANTS } = await import('./catalog.js');
  const { SPECIAL_CASES, GOOD_WITH_HARD_VARIANTS } = await import('./catalog.js');
  const missing = [...E, ...M, ...SPECIAL_CASES, { variants: GOOD_WITH_HARD_VARIANTS }]
    .flatMap((g) => g.variants)
    .filter((id) => !POOL.pieces[id]);
  assert.deepEqual(missing, []);
  const missingEndings = Object.values(ENDING_VARIANTS).flat().filter((id) => !POOL.endings[id]);
  assert.deepEqual(missingEndings, []);
});

test('a word in the note decides a tie inside the tone (R-38)', async () => {
  const { noteCodes } = await import('./noteMatch.js');
  const e = entry({ emotions: ['Сл-3', 'Сл-1'] }); // Гордость x1 + Подъём x1 -> Гордость
  assert.equal(selectAdvice(e, 'water', [], noteCodes('')).advices[0].group, 'pride');
  assert.equal(selectAdvice(e, 'water', [], noteCodes('летала весь сет')).advices[0].group, 'lift');
});

// --- Yana 2026-11-25 (V-64, V-59, V-56) ---

test('V-64: the advice follows the main choice, even if more is marked in "Было и другое"', () => {
  // Main "Скорее непросто": Усталость x1; "Было и другое": Лёгкость, Отличное настроение.
  const p = selectAdvice(entry({ tone: 'hard', emotions: ['Сл-18', 'Сл-8', 'Сл-1'] }), 'water');
  assert.deepEqual(p.advices.map((a) => a.group), ['tired']);
  assert.equal(p.advices[0].special, null); // С-27 only with main "Скорее хорошо"
  assert.equal(p.bag, 'paddling');
});

test('V-64: equal good and hard still gives two advices', () => {
  const p = selectAdvice(entry({ tone: 'good', emotions: ['Сл-1', 'Сл-18'] }), 'water');
  assert.deepEqual(p.advices.map((a) => a.tone), ['hard', 'good']);
});

test('V-64: nothing marked in the main choice -> the marked tone', () => {
  const p = selectAdvice(entry({ tone: 'good', emotions: ['Сл-18'] }), 'water');
  assert.deepEqual(p.advices.map((a) => a.group), ['tired']);
});

test('V-59: motivation group comes only from the main choice', () => {
  // Main "Тянет вперёд": Долг x1; shades: Скука, Лень (more, but not main).
  const p = selectAdvice(entry({ motivationOptions: ['Сл-49', 'Сл-50', 'Сл-52'], emotions: ['Сл-1'] }), 'water');
  assert.equal(p.motivationGroup, 'duty');
});

test('V-56: the same marks 25 times in a row give 25 different advices', () => {
  const e = entry({ emotions: ['Сл-1'] }); // Подъём (5) + Интерес (5)
  const picks = play(Array(25).fill(e));
  const pairs = new Set(picks.map((p) => `${p.advices[0].part12}+${p.part3}`));
  assert.equal(pairs.size, 25);
});

test('V-56: no slot shows the same variant twice in a row', () => {
  // Different marks mixed, so circles of different slots run out of step.
  const a = entry({ emotions: ['Сл-1'], motivationOptions: ['Сл-43'] });
  const b = entry({ tone: 'hard', emotions: ['Сл-18'], motivationOptions: ['Сл-43'] });
  const picks = play([a, b, a, a, b, a, b, b, a, a, a, b, a, b, a, a, b, b, a, a]);
  for (let i = 1; i < picks.length; i++) {
    for (const slot of picks[i].slots) {
      const prev = picks.slice(0, i).reverse().find((p) => p.slots.includes(slot));
      if (prev) assert.notEqual(picks[i].picked[slot], prev.picked[slot], `${slot} at ${i}`);
    }
  }
});

test('V-56: special cases have variants too, in a circle', () => {
  // Страх (Сл-30) + Цель (Сл-42) -> С-23.
  const e = entry({ tone: 'hard', emotions: ['Сл-30'], motivationOptions: ['Сл-42'] });
  const picks = play(Array(4).fill(e)).map((p) => p.advices[0].specialPiece);
  assert.deepEqual(picks, ['С-23', 'С-23.2', 'С-23.3', 'С-23']);
});

test('old picks (version 1) still count for the circles', () => {
  const old = { version: 1, advices: [{ tone: 'good', group: 'lift', part12: 'С-11' }], slots: ['emo:lift'] };
  const p = selectAdvice(entry({ emotions: ['Сл-1'] }), 'water', [old]);
  assert.equal(p.advices[0].part12, 'С-11.2');
});
