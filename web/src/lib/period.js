import { todayIso } from './format.js';

// Periods shared by the diary (G-16, G-4) and the comparison (G-18): the last 7 or 30 days,
// today included, or custom dates (V-15, I-62). The comparison also has "Всё время" (I-58, G-33).
// A period is { type: 'd7' | 'd30' }, { type: 'custom', from, to } with 'YYYY-MM-DD' dates,
// or { type: 'all', from } where `from` is the first training of all.

const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

const MONTHS_GENITIVE = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const pad = (x) => String(x).padStart(2, '0');

// "22 ноября"
export const longDate = (iso) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_GENITIVE[m - 1]}`;
};

export const shortDate = (iso) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]}`;
};

export function shiftIso(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const isIsoDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

// Whole days between two dates.
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

// First and last day of a period, title ("30 дней") and phrase ("за 30 дней").
export function describePeriod(period) {
  const today = todayIso();
  if (period.type === 'all') {
    return { from: period.from ?? today, to: today, title: 'Всё время', phrase: 'за всё время' };
  }
  if (period.type === 'custom') {
    return {
      from: period.from,
      to: period.to,
      title: `${shortDate(period.from)} — ${shortDate(period.to)}`,
      phrase: `с ${shortDate(period.from)} по ${shortDate(period.to)}`,
    };
  }
  const days = period.type === 'd7' ? 7 : 30;
  return { from: shiftIso(today, 1 - days), to: today, title: `${days} дней`, phrase: `за ${days} дней` };
}

export const inRange = (entries, { from, to }) =>
  entries.filter((e) => e.trainingDate >= from && e.trainingDate <= to);
