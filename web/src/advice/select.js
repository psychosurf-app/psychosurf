// Which pieces of the advice a training gets (decision R-38, changed by
// Yana 2026-11-25: V-64, I-59 "ДОПОЛНЕНИЕ 25.11").
//
// Pure function: no texts, no storage, no screens. It gets the training and
// the picks of earlier trainings and returns ids of the pieces to show.
// The pick is saved inside the training, so an old training always shows the
// same advice, and "what was already read" comes from earlier trainings.
//
// Order of rules:
// 1. Tone: the advice follows the MAIN choice of step 1 ("Скорее хорошо /
//    Скорее непросто"), even if more is marked in "Было и другое" (V-64).
//    Equal number of good and hard marks -> two advices, hard first.
//    If nothing of the main tone is marked, the marked tone is used.
//    Words from notes don't change this.
// 2. Group inside the tone: most marked emotions; note words add +1.
//    Equal -> Yana's importance order, but if the previous advice of this tone
//    was about that group, take the next one.
// 3. Motivation (part 3): only options of the main choice ("Тянет вперёд /
//    Не тянет", V-59). Group with most marks, equal -> Yana's order (V-48).
// 4. Special cases (layer 3) replace the assembly; С-27 when the main choice
//    is good and something hard is marked too, never twice in a row.
// 5. Variants go in a circle per slot, with a shift (V-56): part 3 moves one
//    step further each time parts 1-2 finish a full circle, and the final line
//    each time part 3 does. So the same marks give 5 x 5 different advices.
//    The same variant is never shown twice in a row for one slot.

import {
  EMOTION_GROUPS,
  MOTIVATION_GROUPS,
  SPECIAL_CASES,
  GOOD_WITH_HARD_ID,
  GOOD_WITH_HARD_VARIANTS,
  ENDING_VARIANTS,
} from './catalog.js';

export const PICK_VERSION = 2;

const groupOfOption = (groups) =>
  Object.fromEntries(groups.flatMap((g) => g.options.map((code) => [code, g])));

const EMOTION_GROUP_OF = groupOfOption(EMOTION_GROUPS);
const MOTIVATION_GROUP_OF = groupOfOption(MOTIVATION_GROUPS);

const goodBag = (motivation) => (motivation === 'forward' ? 'catch_wave' : 'sunbathing');
const hardBag = (motivation) => (motivation === 'forward' ? 'paddling' : 'wiped_out');

// Counts marked options per group: Map(group -> count).
function countByGroup(codes, groupOf) {
  const counts = new Map();
  for (const code of codes) {
    const g = groupOf[code];
    if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  return counts;
}

// Groups that share the most marks, in Yana's order (rank).
function topGroups(counts) {
  if (counts.size === 0) return [];
  const max = Math.max(...counts.values());
  return [...counts.entries()]
    .filter(([, n]) => n === max)
    .map(([g]) => g)
    .sort((a, b) => a.rank - b.rank);
}

// Group with the most marks; ties by rank, rotating away from `lastId`.
function pickGroup(counts, lastId) {
  const tied = topGroups(counts);
  if (tied.length === 0) return null;
  if (tied.length > 1 && tied[0].id === lastId) return tied[1];
  return tied[0];
}

// All slot keys used by earlier picks, oldest first.
function usedSlots(history) {
  return history.flatMap((pick) => pick?.slots ?? []);
}

// Which variant a slot got in one earlier pick. Picks of version 2 keep it in
// `picked`; older picks are read from their fields.
function variantInPick(pick, slot) {
  if (!pick) return null;
  if (pick.picked) return pick.picked[slot] ?? null;
  if (slot.startsWith('emo:')) return pick.advices?.find((a) => `emo:${a.group}` === slot)?.part12 ?? null;
  if (slot.startsWith('mot:')) return slot === `mot:${pick.motivationGroup}` ? pick.part3 : null;
  if (slot.startsWith('end:')) return slot === `end:${pick.bag}:${pick.sportGroup}` ? pick.ending : null;
  return null;
}

function lastVariant(history, slot) {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i]?.slots?.includes(slot)) return variantInPick(history[i], slot);
  }
  return null;
}

// Last emotion group picked for a tone ('good' | 'hard'), if any.
function lastGroupOfTone(history, tone) {
  for (let i = history.length - 1; i >= 0; i--) {
    const found = history[i]?.advices?.find((a) => a.tone === tone && a.group);
    if (found) return found.group;
  }
  return null;
}

const sum = (m) => [...m.values()].reduce((a, b) => a + b, 0);

/**
 * @param entry   saved training: { tone, emotions, motivation, motivationOptions }
 *                emotions are dictionary codes (use dictionaryCode() for "Точно ничего?" words)
 * @param sportGroup  group of the sport (data/sports.js), 'neutral' for own sport
 * @param history     picks of earlier trainings, oldest first
 * @param noteCodes   dictionary codes found in the note to emotions (noteMatch.js)
 * @returns pick to save in the entry, or null if there is nothing to advise on
 */
export function selectAdvice(entry, sportGroup, history = [], noteCodes = []) {
  const emotionCounts = countByGroup(entry.emotions ?? [], EMOTION_GROUP_OF);
  const byTone = (tone) => new Map([...emotionCounts].filter(([g]) => g.tone === tone));
  const buttons = { good: byTone('good'), hard: byTone('hard') };
  const goodCount = sum(buttons.good);
  const hardCount = sum(buttons.hard);
  if (goodCount + hardCount === 0) return null; // "really nothing": no emotion advice

  // Note words: +1 to their group, only inside a tone that already has marks.
  const withNote = { good: new Map(buttons.good), hard: new Map(buttons.hard) };
  for (const g of countByGroup(noteCodes, EMOTION_GROUP_OF).keys()) {
    const side = withNote[g.tone];
    if (side.size > 0) side.set(g, (side.get(g) ?? 0) + 1);
  }

  // Rule 1: main choice of step 1, unless nothing of it is marked.
  const count = { good: goodCount, hard: hardCount };
  const mainTone = (entry.tone === 'good' || entry.tone === 'hard') && count[entry.tone] > 0
    ? entry.tone
    : goodCount > 0 ? 'good' : 'hard';
  const tones = goodCount === hardCount ? ['hard', 'good'] : [mainTone];

  const used = usedSlots(history);
  const slots = [];
  const picked = {};
  // Variant for a slot: n-th use of the slot, moved by `shift`, never the same
  // as last time. Returns the id and how many full circles the slot has made.
  const take = (slot, variants, shift = 0) => {
    if (variants.length === 0) return { id: null, circles: 0 };
    const n = used.filter((s) => s === slot).length;
    let i = (n + shift) % variants.length;
    if (variants.length > 1 && variants[i] === lastVariant(history, slot)) i = (i + 1) % variants.length;
    slots.push(slot);
    picked[slot] = variants[i];
    return { id: variants[i], circles: Math.floor(n / variants.length) };
  };

  // Rule 3: motivation group from options of the main choice only.
  const motivationCounts = countByGroup(
    (entry.motivationOptions ?? []).filter(
      (c) => MOTIVATION_GROUP_OF[c]?.sign === entry.motivation,
    ),
    MOTIVATION_GROUP_OF,
  );
  const motivationGroup = pickGroup(motivationCounts, null);
  const motivationTied = topGroups(motivationCounts).map((g) => g.id);

  // Rule 2: group inside each tone.
  const advices = tones.map((tone) => {
    const last = lastGroupOfTone(history, tone);
    const group = pickGroup(withNote[tone], last);
    const tied = topGroups(withNote[tone]).map((g) => g.id);
    // Did the note change the group or make a tie? (line "Заметку мы тоже учли").
    const plainGroup = pickGroup(buttons[tone], last);
    const plainTied = topGroups(buttons[tone]);
    const noteMoved =
      plainGroup?.id !== group.id || (tied.length > 1 && plainTied.length < 2);
    return {
      tone,
      group: group.id,
      groupName: group.name,
      tied: tied.length > 1 ? tied : null,
      rotatedFrom: tied.length > 1 && tied[0] !== group.id ? tied[0] : null,
      noteMoved,
      part12: null,
      special: null,
      specialPiece: null,
    };
  });

  let bag = entry.tone === 'good' ? goodBag(entry.motivation) : hardBag(entry.motivation);
  let lineType = tones.length === 2 ? 'tie' : 'single';

  // Rule 4: special cases only when there is one advice (it has its own part 3).
  if (advices.length === 1) {
    const a = advices[0];
    const lastWasGoodWithHard = history.at(-1)?.advices?.[0]?.special === GOOD_WITH_HARD_ID;
    const goodWithHard =
      a.tone === 'good' && hardCount > 0 && !lastWasGoodWithHard
        ? { id: GOOD_WITH_HARD_ID, bag: goodBag(entry.motivation), variants: GOOD_WITH_HARD_VARIANTS }
        : null;
    const special =
      goodWithHard ??
      SPECIAL_CASES.find(
        (s) => s.emotion.includes(a.group) && s.motivation === motivationGroup?.id,
      );
    if (special) {
      a.special = special.id;
      bag = special.bag;
      if (special.id === GOOD_WITH_HARD_ID) lineType = 'good_with_hard';
    }
  }

  // Rule 5: variants with a shift.
  let circles = 0;
  for (const [i, a] of advices.entries()) {
    if (a.special) {
      const special = a.special === GOOD_WITH_HARD_ID
        ? { variants: GOOD_WITH_HARD_VARIANTS }
        : SPECIAL_CASES.find((s) => s.id === a.special);
      const got = take(`sp:${a.special}`, special.variants);
      a.specialPiece = got.id;
      if (i === 0) circles = got.circles;
      continue;
    }
    const group = EMOTION_GROUPS.find((g) => g.id === a.group);
    const got = take(`emo:${group.id}`, group.variants);
    a.part12 = got.id;
    if (i === 0) circles = got.circles;
  }

  const hasSpecial = advices.some((a) => a.special);
  let part3 = null;
  if (!hasSpecial && motivationGroup) {
    const got = take(`mot:${motivationGroup.id}`, motivationGroup.variants, circles);
    part3 = got.id;
    circles = got.circles;
  }
  const ending = take(`end:${bag}:${sportGroup}`, ENDING_VARIANTS[bag] ?? [], circles).id;

  return {
    version: PICK_VERSION,
    mainTone,
    advices,
    motivationGroup: motivationGroup?.id ?? null,
    motivationTied: motivationTied.length > 1 ? motivationTied : null,
    part3,
    bag,
    sportGroup,
    ending,
    lineType,
    slots,
    picked,
  };
}

// Id of the piece with parts 1-2 of one advice (a special case or a group variant).
export const pieceOf = (advice) => advice.specialPiece ?? advice.special ?? advice.part12;
