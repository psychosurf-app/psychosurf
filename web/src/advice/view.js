// Turns a saved pick (ids, R-38) into what the advice screen shows (G-23).
// No texts are written here: everything comes from Yana's pool or her
// approved line templates (I-50). Nothing is generated (R-8).

import { EMOTION_GROUPS, MOTIVATION_GROUPS, MOTIVATION_TIE_REASONS, SPECIAL_CASES } from './catalog.js';
import { OPTION_BY_CODE, dictionaryCode } from '../data/options.js';
import { pieceOf } from './select.js';

export const PART_TITLES = { part1: 'Что происходит', part2: 'На что обратить внимание' };

export const ARTICLE_TITLES = {
  burnout: 'Почитать про выгорание',
  trauma: 'Почитать про травмы',
  emotions: 'Почитать про эмоции',
};

// Label in the accusative case: "Ты отметил апатию", not "апатия".
// In the dictionary only feminine nouns start a label with -а/-я
// (Эйфория, Апатия, Досада, Самокритика, Тревога, Агрессия), so the first word is enough.
// Words of the "Точно ничего?" screen are phrases, they go in quotes as they are.
function label(code) {
  const o = OPTION_BY_CODE[code];
  if (!o) return '';
  if (o.nothingOnly) return `«${o.label.toLowerCase()}»`;
  const [first, ...rest] = o.label.toLowerCase().split(' ');
  const acc = first.endsWith('я') ? `${first.slice(0, -1)}ю` : first.endsWith('а') ? `${first.slice(0, -1)}у` : first;
  return [acc, ...rest].join(' ');
}

// "a", "a и b", "a, b и c": all marked emotions, no limit (V-46, Yana 2026-11-13).
const joinRu = (labels) =>
  labels.length <= 1 ? (labels[0] ?? '') : `${labels.slice(0, -1).join(', ')} и ${labels.at(-1)}`;

export function listEmotions(codes) {
  return joinRu(codes.map(label).filter(Boolean));
}

// Motivation options go in quotes as they are on the buttons: they are
// phrases, not nouns (I-51, Yana's examples in I-59: «Обязан продолжать ради цели»).
export function listMotivation(codes) {
  return joinRu(codes.map((c) => OPTION_BY_CODE[c]?.label).filter(Boolean).map((l) => `«${l}»`));
}

const groupById = Object.fromEntries(EMOTION_GROUPS.map((g) => [g.id, g]));
const groupOfCode = Object.fromEntries(
  EMOTION_GROUPS.flatMap((g) => g.options.map((c) => [c, g])),
);
const motivationGroupById = Object.fromEntries(MOTIVATION_GROUPS.map((g) => [g.id, g]));
const motivationGroupOfCode = Object.fromEntries(
  MOTIVATION_GROUPS.flatMap((g) => g.options.map((c) => [c, g])),
);

// Marked emotions (buttons only), by tone and by group.
function marked(entry) {
  const codes = entry.emotions ?? [];
  const of = (pred) => codes.filter((c) => pred(groupOfCode[dictionaryCode(c)]));
  return {
    all: of((g) => Boolean(g)),
    tone: (tone) => of((g) => g?.tone === tone),
    inGroups: (ids) => of((g) => ids.includes(g?.id)),
  };
}

const TONE_LABEL = { good: 'Скорее хорошо', hard: 'Скорее непросто' };
const otherTone = (tone) => (tone === 'good' ? 'hard' : 'good');
const quoted = (names) => joinRu(names.map((n) => `«${n}»`));
const without = (codes, out) => codes.filter((c) => !out.includes(c));

// "между двумя состояниями: «А» и «Б»" / "между несколькими состояниями: «А», «Б» и «В»".
function between(names, word) {
  return `между ${names.length === 2 ? 'двумя' : 'несколькими'} ${word}: ${quoted(names)}`;
}

// Which of the tied states the advice is about (I-50 item 4, R-38 item 2, I-59 25.11).
function choiceSentence(advice) {
  const name = groupById[advice.group].name;
  if (advice.rotatedFrom) {
    return `В прошлый раз мы говорили про «${groupById[advice.rotatedFrom].name}», поэтому сегодня — про «${name}».`;
  }
  return `Поговорим про «${name}»: это состояние сейчас важнее разобрать первым.`;
}

const NOTE_TAIL = ' Заметку мы тоже учли: в ней ты написал о похожих чувствах.';

// The small line above the advice: I-50 and I-59 (Э1-Э9), texts approved by
// Yana 2026-11-10, 11-16, 11-20 and 11-25. All marks are named (rule 1 of 25.11).
export function introLine(entry, pick) {
  const m = marked(entry);
  const first = pick.advices[0];

  // Э6: equal good and hard, two advices.
  if (pick.advices.length === 2) {
    const [a, b] = pick.advices.map((x) => groupById[x.group].name);
    return `Сегодня у тебя было поровну и хорошего, и непростого: ${listEmotions(m.tone('good'))}, а рядом ${listEmotions(m.tone('hard'))}. Поэтому сегодня два совета: о состоянии «${a}» и о состоянии «${b}».`;
  }

  // Э7: С-27.
  if (pick.lineType === 'good_with_hard') {
    return `Ты отметил ${listEmotions(m.tone('good'))}, но в «Было и другое» добавил ${listEmotions(m.tone('hard'))}. Тренировка прошла хорошо, а рядом было и что-то тяжёлое. Этот совет — о таком сочетании.`;
  }

  // Э7: special cases С-21 … С-29 (I-50 item 5) + everything else that was marked.
  if (first.special) {
    const special = SPECIAL_CASES.find((sc) => sc.id === first.special);
    const emotions = m.tone(first.tone);
    const options = special ? motivationOptionsOf(entry, [special.motivation]) : [];
    if (!emotions.length || !options.length) return null;
    // One list: "лёгкость, «Скука» и «Лень»" (Yana's example, 25.11).
    const rest = joinRu([
      ...without(m.all, emotions).map(label),
      ...without(entry.motivationOptions ?? [], options).map((c) => OPTION_BY_CODE[c]?.label).filter(Boolean).map((l) => `«${l}»`),
    ].filter(Boolean));
    const tail = rest ? ` А ещё ты отметил ${rest}, но сегодня главное — это сочетание.` : '';
    return `Ты отметил ${listEmotions(emotions)} и в мотивации ${listMotivation(options)}. Такие чувства и настрой влияют друг на друга и вместе говорят больше, чем по отдельности. Поэтому сегодня совет — про это сочетание.${tail}`;
  }

  const name = groupById[first.group].name;
  const main = m.tone(first.tone);
  const other = m.tone(otherTone(first.tone));
  const own = m.inGroups([first.group]);

  // Э8: the group comes only from the note.
  if (own.length === 0) {
    return `Ты отметил ${listEmotions(m.all)}, а в заметке написал о чувствах, которые мы объединяем в состояние «${name}». Сегодня совет о нём.`;
  }
  const note = first.noteMoved ? NOTE_TAIL : '';
  const tied = first.tied?.map((id) => groupById[id].name);

  // Э9: more marked in "Было и другое" than in the main choice.
  if (other.length > main.length) {
    return `Ты отметил ${listEmotions(main)}, а ещё ${listEmotions(other)} — это мы учли на графике. Главным ты выбрал «${TONE_LABEL[first.tone]}», поэтому совет о состоянии «${name}».${note}`;
  }

  // Э4, Э5: both tones, the main one has more.
  if (other.length > 0) {
    const start = `Ты отметил ${listEmotions(main)}, а ещё немного ${listEmotions(other)}.`;
    if (tied) return `${start} Больше всего твоих чувств поровну о состояниях ${quoted(tied)}. ${choiceSentence(first)}${note}`;
    return `${start} Больше всего твоих чувств — о состоянии «${name}», поэтому совет о нём.${note}`;
  }

  // Э3: one tone, two or more states with the same number of marks.
  if (tied) {
    const inTied = m.inGroups(first.tied);
    const rest = without(main, inTied);
    const restSentence = rest.length ? ` А ещё ты отметил ${listEmotions(rest)}.` : '';
    return `Сегодня твои чувства — ${listEmotions(inTied)} — поровну разделились ${between(tied, 'состояниями')}. ${choiceSentence(first)}${restSentence}${note}`;
  }

  // Э2: one tone, several states, the chosen one has the most.
  const rest = without(main, own);
  if (rest.length) {
    return `Ты отметил ${listEmotions(own)}. Похожие чувства мы объединяем в состояние «${name}». А ещё ${listEmotions(rest)}, но больше всего твоих чувств — о состоянии «${name}», поэтому совет о нём.${note}`;
  }

  // Э1: one tone, one state.
  return `Ты отметил ${listEmotions(own)}. Похожие чувства мы объединяем в состояние «${name}». Каждый раз совет раскрывает его с новой стороны.${note}`;
}

const motivationOptionsOf = (entry, groupIds) =>
  (entry.motivationOptions ?? []).filter((c) => groupIds.includes(motivationGroupOfCode[c]?.id));

// Picks saved before 2026-11-17 have no `motivationTied`: count it from the entry.
function tiedFromEntry(entry) {
  const counts = new Map();
  for (const c of entry.motivationOptions ?? []) {
    const g = motivationGroupOfCode[c];
    if (g?.sign === entry.motivation) counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  if (counts.size === 0) return [];
  const max = Math.max(...counts.values());
  return [...counts].filter(([, n]) => n === max).map(([g]) => g).sort((a, b) => a.rank - b.rank).map((g) => g.id);
}

// The small line above part 3: I-51 and I-59 (М1-М4), texts approved by Yana
// 2026-11-13, 11-16, 11-20 and 11-25. The main choice ("Тянет вперёд / Не тянет")
// sets the group; options of the other side are shades: they lower the point
// on the chart (R-25), so the line says so.
export function motivationLine(entry, pick) {
  const all = entry.motivationOptions ?? [];

  // С-27: its part 3 is its own, the line only names the motivation (25.11).
  if (pick.lineType === 'good_with_hard') {
    return all.length ? `Про мотивацию ты отметил ${listMotivation(all)} — это мы учли на графике.` : null;
  }

  const group = motivationGroupById[pick.motivationGroup];
  if (!group || !pick.part3) return null;
  const name = group.name;
  const main = all.filter((c) => motivationGroupOfCode[c]?.sign === entry.motivation);
  const shades = without(all, main);
  const shadesSentence = shades.length ? ` Ещё ты отметил ${listMotivation(shades)} — это мы учли на графике.` : '';
  const tied = pick.motivationTied ?? (pick.motivationTied === undefined ? tiedFromEntry(entry) : []);

  // М3: two or more groups with the same number of marks.
  if (tied.length > 1) {
    const inTied = motivationOptionsOf(entry, tied).filter((c) => main.includes(c));
    const rest = without(main, inTied);
    const reason = MOTIVATION_TIE_REASONS[group.id];
    const names = tied.map((id) => motivationGroupById[id].name);
    const restSentence = rest.length ? ` А ещё ты отметил ${listMotivation(rest)}.` : '';
    return `Сегодня твои отметки про мотивацию — ${listMotivation(inTied)} — поровну разделились ${between(names, 'настроями')}. Поговорим про «${name}»${reason ? `: ${reason}` : ''}.${restSentence}${shadesSentence}`;
  }

  const own = motivationOptionsOf(entry, [group.id]).filter((c) => main.includes(c));
  const rest = without(main, own);

  // М2: several groups, the chosen one has the most.
  if (rest.length) {
    return `Про мотивацию ты отметил ${listMotivation(own)} — такой настрой мы называем «${name}». А ещё ${listMotivation(rest)}, но больше всего твоих отметок про «${name}», поэтому поговорим про этот настрой.${shadesSentence}`;
  }

  // М4: one group + shades.
  if (shades.length) {
    return `Про мотивацию ты отметил ${listMotivation(own)} — такой настрой мы называем «${name}». А ещё ${listMotivation(shades)} — это мы учли на графике, а поговорим про главное — про «${name}».`;
  }

  // М1: one group.
  return `Про мотивацию ты отметил ${listMotivation(own)}. Такой настрой мы называем «${name}».`;
}

// Everything the screen needs, read from the pool by ids.
export function adviceView(entry, pick, pool) {
  const piece = (id) => (id ? pool.pieces[id] ?? {} : {});
  const ending = pool.endings[pick.ending]?.[pick.sportGroup] ?? null;

  const tabs = pick.advices.map((a) => {
    const p = piece(pieceOf(a));
    return {
      key: pieceOf(a),
      groupName: a.special ? null : groupById[a.group].name,
      part1: p.part1 ?? null,
      part2: p.part2 ?? null,
      flag: p.flag ?? null,
      articles: p.articles ?? [],
    };
  });

  // Part 3: of the special case, or of the motivation group (shared for two advices).
  const special = pick.advices.find((a) => a.special);
  const part3Piece = special ? piece(pieceOf(special)) : piece(pick.part3);

  const articles = [
    ...new Set([...tabs.flatMap((t) => t.articles), ...(special ? [] : part3Piece.articles ?? [])]),
  ];

  return {
    intro: introLine(entry, pick),
    motivationLine: motivationLine(entry, pick),
    tabs,
    part3: part3Piece.part3 ?? null,
    part3Title: ending?.heading ?? 'Как двигаться дальше',
    finalLine: ending?.line ?? null,
    articles,
  };
}
