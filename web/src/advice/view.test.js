// Lines above the advice and above part 3: Yana's full set (I-59, 2026-11-20
// and 2026-11-25). Expected strings are Yana's approved examples where she gave one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectAdvice } from './select.js';
import { introLine, motivationLine } from './view.js';

const pickFor = (entry, history = [], note = []) => selectAdvice(entry, 'water', history, note);
const e = (over) => ({ tone: 'hard', emotions: [], motivation: 'forward', motivationOptions: ['Сл-41'], ...over });

test('Э1: one tone, one state', () => {
  const entry = e({ emotions: ['Сл-18'] });
  assert.equal(
    introLine(entry, pickFor(entry)),
    'Ты отметил усталость. Похожие чувства мы объединяем в состояние «Усталость». Каждый раз совет раскрывает его с новой стороны.',
  );
});

test('Э2: one tone, several states, the chosen one has the most (Yana\'s example)', () => {
  const entry = e({ emotions: ['Сл-18', 'Сл-19', 'Сл-39'] });
  assert.equal(
    introLine(entry, pickFor(entry)),
    'Ты отметил усталость и тяжесть. Похожие чувства мы объединяем в состояние «Усталость». А ещё злость, но больше всего твоих чувств — о состоянии «Усталость», поэтому совет о нём.',
  );
});

test('Э3: equal states, all their marks named (Yana\'s example)', () => {
  const entry = e({ tone: 'good', emotions: ['Сл-3', 'Сл-11', 'Сл-1', 'Сл-5'] });
  assert.equal(
    introLine(entry, pickFor(entry)),
    'Сегодня твои чувства — гордость за себя, чувство победы, отличное настроение и воодушевление — поровну разделились между двумя состояниями: «Гордость» и «Подъём». Поговорим про «Гордость»: это состояние сейчас важнее разобрать первым.',
  );
});

test('Э3: next time the other state, with Yana\'s alternation line', () => {
  const entry = e({ tone: 'good', emotions: ['Сл-3', 'Сл-1'] });
  const first = pickFor(entry);
  const second = pickFor(entry, [first]);
  assert.equal(second.advices[0].group, 'lift');
  assert.equal(
    introLine(entry, second),
    'Сегодня твои чувства — гордость за себя и отличное настроение — поровну разделились между двумя состояниями: «Гордость» и «Подъём». В прошлый раз мы говорили про «Гордость», поэтому сегодня — про «Подъём».',
  );
});

test('Э3: three states and a smaller one at the end', () => {
  // Пустота, Страх, Злость one each... plus nothing smaller: use two marks each + one Усталость.
  const entry = e({ emotions: ['Сл-24', 'Сл-25', 'Сл-30', 'Сл-33', 'Сл-39', 'Сл-34', 'Сл-18'] });
  const line = introLine(entry, pickFor(entry));
  assert.match(line, /поровну разделились между несколькими состояниями: «Пустота», «Страх и тревога» и «Злость и раздражение»\. Поговорим про «Пустота»: это состояние сейчас важнее разобрать первым\. А ещё ты отметил усталость\.$/);
});

test('Э4: both tones, the main one has more', () => {
  const entry = e({ emotions: ['Сл-18', 'Сл-19', 'Сл-1'] });
  assert.equal(
    introLine(entry, pickFor(entry)),
    'Ты отметил усталость и тяжесть, а ещё немного отличное настроение. Больше всего твоих чувств — о состоянии «Усталость», поэтому совет о нём.',
  );
});

test('Э5: both tones, equal states inside the main one', () => {
  const entry = e({ emotions: ['Сл-18', 'Сл-30', 'Сл-1'] });
  assert.equal(
    introLine(entry, pickFor(entry)),
    'Ты отметил усталость и страх, а ещё немного отличное настроение. Больше всего твоих чувств поровну о состояниях «Страх и тревога» и «Усталость». Поговорим про «Страх и тревога»: это состояние сейчас важнее разобрать первым.',
  );
});

test('Э6: equal good and hard, two advices', () => {
  const entry = e({ emotions: ['Сл-1', 'Сл-18'] });
  assert.equal(
    introLine(entry, pickFor(entry)),
    'Сегодня у тебя было поровну и хорошего, и непростого: отличное настроение, а рядом усталость. Поэтому сегодня два совета: о состоянии «Усталость» и о состоянии «Подъём».',
  );
});

test('Э7: special case names everything else that was marked (Yana\'s example tail)', () => {
  // Усталость + Долг -> С-21; Лёгкость in "Было и другое", Скука and Лень as shades.
  const entry = e({ emotions: ['Сл-18', 'Сл-19', 'Сл-8'], motivationOptions: ['Сл-49', 'Сл-50', 'Сл-52'] });
  const pick = pickFor(entry);
  assert.equal(pick.advices[0].special, 'С-21');
  assert.equal(
    introLine(entry, pick),
    'Ты отметил усталость и тяжесть и в мотивации «Обязан продолжать ради цели». Такие чувства и настрой влияют друг на друга и вместе говорят больше, чем по отдельности. Поэтому сегодня совет — про это сочетание. А ещё ты отметил лёгкость, «Скука» и «Лень», но сегодня главное — это сочетание.',
  );
  assert.equal(motivationLine(entry, pick), null);
});

test('Э7: С-27 names its motivation before part 3', () => {
  const entry = e({ tone: 'good', emotions: ['Сл-1', 'Сл-2', 'Сл-18'], motivationOptions: ['Сл-41', 'Сл-50'] });
  const pick = pickFor(entry);
  assert.equal(pick.advices[0].special, 'С-27');
  assert.equal(motivationLine(entry, pick), 'Про мотивацию ты отметил «Вдохновение» и «Скука» — это мы учли на графике.');
});

test('Э8: the state comes only from the note', () => {
  // Усталость marked, "злюсь" in the note: Злость (rank 3) ties and wins.
  const entry = e({ emotions: ['Сл-18'] });
  const pick = pickFor(entry, [], ['Сл-39']);
  assert.equal(pick.advices[0].group, 'anger');
  assert.equal(
    introLine(entry, pick),
    'Ты отметил усталость, а в заметке написал о чувствах, которые мы объединяем в состояние «Злость и раздражение». Сегодня совет о нём.',
  );
});

test('Э9: more in "Было и другое" than in the main choice (Yana\'s example)', () => {
  const entry = e({ emotions: ['Сл-18', 'Сл-8', 'Сл-1'] });
  assert.equal(
    introLine(entry, pickFor(entry)),
    'Ты отметил усталость, а ещё лёгкость и отличное настроение — это мы учли на графике. Главным ты выбрал «Скорее непросто», поэтому совет о состоянии «Усталость».',
  );
});

test('note tail: the note changed which state is chosen', () => {
  // Усталость x1, Злость x1 by buttons -> Злость by rank; note about tiredness -> Усталость.
  const entry = e({ emotions: ['Сл-18', 'Сл-39'] });
  const pick = pickFor(entry, [], ['Сл-19']);
  assert.equal(pick.advices[0].group, 'tired');
  assert.match(introLine(entry, pick), / Заметку мы тоже учли: в ней ты написал о похожих чувствах\.$/);
  assert.doesNotMatch(introLine(entry, pickFor(entry)), /Заметку/);
});

test('М1: one group', () => {
  const entry = e({ emotions: ['Сл-18'], motivationOptions: ['Сл-41', 'Сл-43'] });
  assert.equal(motivationLine(entry, pickFor(entry)), 'Про мотивацию ты отметил «Вдохновение» и «Интерес». Такой настрой мы называем «Интерес».');
});

test('М2: several groups, the chosen one has the most (Yana\'s example)', () => {
  const entry = e({ emotions: ['Сл-18'], motivationOptions: ['Сл-46', 'Сл-48', 'Сл-43'] });
  assert.equal(
    motivationLine(entry, pickFor(entry)),
    'Про мотивацию ты отметил «Решимость» и «Целеустремлённость» — такой настрой мы называем «Цель». А ещё «Интерес», но больше всего твоих отметок про «Цель», поэтому поговорим про этот настрой.',
  );
});

test('М3: equal groups, all their options named (Yana\'s example 25.11)', () => {
  const entry = e({ emotions: ['Сл-18'], motivationOptions: ['Сл-41', 'Сл-45', 'Сл-42', 'Сл-47'] });
  assert.equal(
    motivationLine(entry, pickFor(entry)),
    'Сегодня твои отметки про мотивацию — «Вдохновение», «Предвкушение», «Жажда новых целей» и «Желание прогресса» — поровну разделились между двумя настроями: «Цель» и «Интерес». Поговорим про «Цель»: цель задаёт направление, а интерес помогает по нему идти.',
  );
});

test('М4: one group + shades (Yana\'s example)', () => {
  const entry = e({ tone: 'good', emotions: ['Сл-1'], motivationOptions: ['Сл-49', 'Сл-50'] });
  assert.equal(
    motivationLine(entry, pickFor(entry)),
    'Про мотивацию ты отметил «Обязан продолжать ради цели» — такой настрой мы называем «Долг». А ещё «Скука» — это мы учли на графике, а поговорим про главное — про «Долг».',
  );
});

test('М2 + shades: shades go last as a separate sentence', () => {
  const entry = e({ emotions: ['Сл-18'], motivationOptions: ['Сл-46', 'Сл-48', 'Сл-43', 'Сл-50'] });
  assert.match(motivationLine(entry, pickFor(entry)), /поэтому поговорим про этот настрой\. Ещё ты отметил «Скука» — это мы учли на графике\.$/);
});

test('final lines go in a circle and shift after a full circle of part 3', () => {
  const entry = e({ tone: 'good', emotions: ['Сл-1'] });
  const history = [];
  for (let i = 0; i < 6; i++) history.push(pickFor(entry, history));
  assert.deepEqual(history.map((p) => p.ending), ['С-1', 'С-1.2', 'С-1.3', 'С-1.4', 'С-1.5', 'С-1.2']);
});
