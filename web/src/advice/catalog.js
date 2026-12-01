// Map of Yana's advice pool WITHOUT the texts (decision R-38, 2026-11-13).
//
// Only ids, groups and which dictionary options belong to which group.
// The texts themselves never go into this public repo (R-34): they live in
// the separate test build (R-39) and later on the server.
// Source of truth: sheet "Пул советов" (columns № and "Состояние / эмоция").
//
// Variant lists are ordered: the first id is the base text, the rest are
// extra variants in number order (V-43, item 5). Add new variants to the end.

// Emotion groups, layer 2 (parts 1-2 of an advice).
// `rank`: Yana's order of importance, 1 = most important (V-42).
// `name`: what the user sees (I-50); ids stay internal.
export const EMOTION_GROUPS = [
  { id: 'empty', name: 'Пустота', tone: 'hard', rank: 1,
    options: ['Сл-24', 'Сл-25'], variants: ['С-6', 'С-6.2', 'С-6.3', 'С-6.4', 'С-6.5'] },
  { id: 'fear', name: 'Страх и тревога', tone: 'hard', rank: 2,
    options: ['Сл-29', 'Сл-30', 'Сл-33'], variants: ['С-9', 'С-9.2', 'С-9.3', 'С-9.4', 'С-9.5'] },
  { id: 'anger', name: 'Злость и раздражение', tone: 'hard', rank: 3,
    options: ['Сл-34', 'Сл-35', 'Сл-38', 'Сл-39'], variants: ['С-10', 'С-10.2', 'С-10.3', 'С-10.4', 'С-10.5'] },
  { id: 'selfcrit', name: 'Самокритика', tone: 'hard', rank: 4,
    options: ['Сл-28', 'Сл-31', 'Сл-32', 'Сл-36'], variants: ['С-8', 'С-8.2', 'С-8.3', 'С-8.4', 'С-8.5'] },
  { id: 'tired', name: 'Усталость', tone: 'hard', rank: 5,
    options: ['Сл-18', 'Сл-19', 'Сл-20', 'Сл-21', 'Сл-22', 'Сл-23'], variants: ['С-5', 'С-5.2', 'С-5.3', 'С-5.4', 'С-5.5'] },
  { id: 'letdown', name: 'Разочарование', tone: 'hard', rank: 6,
    options: ['Сл-26', 'Сл-27', 'Сл-37'], variants: ['С-7', 'С-7.2', 'С-7.3', 'С-7.4', 'С-7.5'] },
  { id: 'pride', name: 'Гордость', tone: 'good', rank: 7,
    options: ['Сл-3', 'Сл-10', 'Сл-11', 'Сл-17'],
    variants: ['С-12', 'С-12.2', 'С-12.3', 'С-12.4', 'С-12.5'] },
  { id: 'lift', name: 'Подъём', tone: 'good', rank: 8,
    options: ['Сл-1', 'Сл-2', 'Сл-5', 'Сл-6', 'Сл-7', 'Сл-8'],
    variants: ['С-11', 'С-11.2', 'С-11.3', 'С-11.4', 'С-11.5'] },
  { id: 'calm', name: 'Покой', tone: 'good', rank: 9,
    options: ['Сл-4', 'Сл-9', 'Сл-12', 'Сл-13', 'Сл-14', 'Сл-15', 'Сл-16'],
    variants: ['С-13', 'С-13.2', 'С-13.3', 'С-13.4', 'С-13.5'] },
];

// Motivation groups, layer 2 (part 3 of an advice).
// `rank`: Yana's order when two groups of the same sign have the same number
// of marked options (V-48, 2026-11-13). "Тянет": Долг -> Цель -> Интерес.
// "Не тянет": Хочу бросить -> Через не хочу -> Скука -> Потолок.
// `name`: what the user sees (I-51).
export const MOTIVATION_GROUPS = [
  { id: 'duty', name: 'Долг', sign: 'forward', rank: 1,
    options: ['Сл-49'], variants: ['С-16', 'С-16.2', 'С-16.3', 'С-16.4', 'С-16.5'] },
  { id: 'goal', name: 'Цель', sign: 'forward', rank: 2,
    options: ['Сл-42', 'Сл-46', 'Сл-47', 'Сл-48'],
    variants: ['С-15', 'С-15.2', 'С-15.3', 'С-15.4', 'С-15.5'] },
  { id: 'interest', name: 'Интерес', sign: 'forward', rank: 3,
    options: ['Сл-41', 'Сл-43', 'Сл-44', 'Сл-45'],
    variants: ['С-14', 'С-14.2', 'С-14.3', 'С-14.4', 'С-14.5'] },
  { id: 'quit', name: 'Хочу бросить', sign: 'not_forward', rank: 4,
    options: ['Сл-56', 'Сл-57'], variants: ['С-19', 'С-19.2', 'С-19.3', 'С-19.4', 'С-19.5'] },
  { id: 'reluctant', name: 'Через не хочу', sign: 'not_forward', rank: 5,
    options: ['Сл-52', 'Сл-53', 'Сл-54'], variants: ['С-18', 'С-18.2', 'С-18.3', 'С-18.4', 'С-18.5'] },
  { id: 'boredom', name: 'Скука', sign: 'not_forward', rank: 6,
    options: ['Сл-50', 'Сл-51', 'Сл-55'], variants: ['С-17', 'С-17.2', 'С-17.3', 'С-17.4', 'С-17.5'] },
  { id: 'ceiling', name: 'Потолок', sign: 'not_forward', rank: 7,
    options: ['Сл-58', 'Сл-59'], variants: ['С-20', 'С-20.2', 'С-20.3', 'С-20.4', 'С-20.5'] },
];

// Why this group is talked about when two motivation groups tie (I-51, item 2).
// Approved by Yana (2026-11-13 and 2026-11-16, V-54). Интерес and Потолок need
// none: they are last in the order, so they never win a tie.
export const MOTIVATION_TIE_REASONS = {
  duty: 'этот настрой сильнее всего влияет на то, с каким чувством ты придёшь на следующую тренировку',
  goal: 'цель задаёт направление, а интерес помогает по нему идти',
  quit: 'это самый громкий сигнал, и его важно услышать первым',
  reluctant: 'этот настрой сильнее всего мешает дойти до следующей тренировки',
  boredom: 'скука часто приходит раньше, и если вовремя её заметить, до ощущения потолка может и не дойти',
};

// Special cases, layer 3: a full advice that replaces the assembly.
// `variants`: base text first, then Yana's extra variants (V-56, wave 3).
// `emotion` lists emotion groups that trigger it, `motivation` the motivation group.
// `bag`: whose part-3 heading and final line it uses.
export const SPECIAL_CASES = [
  { id: 'С-21', emotion: ['tired', 'empty'], motivation: 'duty', bag: 'paddling',
    variants: ['С-21', 'С-21.2', 'С-21.3'] },
  { id: 'С-22', emotion: ['empty'], motivation: 'quit', bag: 'wiped_out',
    variants: ['С-22', 'С-22.2', 'С-22.3'] },
  { id: 'С-23', emotion: ['fear'], motivation: 'goal', bag: 'paddling',
    variants: ['С-23', 'С-23.2', 'С-23.3'] },
  { id: 'С-24', emotion: ['anger'], motivation: 'quit', bag: 'wiped_out',
    variants: ['С-24', 'С-24.2', 'С-24.3'] },
  { id: 'С-25', emotion: ['selfcrit'], motivation: 'duty', bag: 'paddling',
    variants: ['С-25', 'С-25.2', 'С-25.3'] },
  { id: 'С-26', emotion: ['pride'], motivation: 'ceiling', bag: 'sunbathing',
    variants: ['С-26', 'С-26.2', 'С-26.3'] },
  { id: 'С-28', emotion: ['calm'], motivation: 'boredom', bag: 'sunbathing',
    variants: ['С-28', 'С-28.2', 'С-28.3'] },
  { id: 'С-29', emotion: ['fear'], motivation: 'quit', bag: 'wiped_out',
    variants: ['С-29', 'С-29.2', 'С-29.3'] },
];

// С-27: main choice "Скорее хорошо" + something hard in "Было и другое".
// Its bag follows motivation.
export const GOOD_WITH_HARD_ID = 'С-27';
export const GOOD_WITH_HARD_VARIANTS = ['С-27', 'С-27.2', 'С-27.3'];

// Part-3 heading + final line, per bag and sport group (column M of the base advice).
// Base first, then Yana's extra final lines (I-47, approved 2026-11-16) in a
// circle (R-38 item 4). The heading stays the same in all variants.
// In pool.json the extra lines are ids like 'С-1.2' (tools/build_pool.py).
export const ENDING_VARIANTS = {
  catch_wave: ['С-1', 'С-1.2', 'С-1.3', 'С-1.4', 'С-1.5'],
  sunbathing: ['С-3', 'С-3.2', 'С-3.3', 'С-3.4', 'С-3.5'],
  paddling: ['С-2', 'С-2.2', 'С-2.3', 'С-2.4', 'С-2.5'],
  wiped_out: ['С-4', 'С-4.2', 'С-4.3', 'С-4.4', 'С-4.5'],
};

// "Приём дня" is no longer part of the advice (R-38 item 7, R-40, 2026-11-16):
// it is a separate card on the main screen.
