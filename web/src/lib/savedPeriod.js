import { isIsoDate } from './period.js';

// Reads a remembered period (I-62). Anything broken or unknown gives the default, 30 days.
export function parsePeriod(text, { allTime = false } = {}) {
  try {
    const p = JSON.parse(text);
    if (p?.type === 'd7' || p?.type === 'd30') return { type: p.type };
    if (p?.type === 'all' && allTime) return { type: 'all' };
    if (p?.type === 'custom' && isIsoDate(p.from) && isIsoDate(p.to) && p.from <= p.to) {
      return { type: 'custom', from: p.from, to: p.to };
    }
  } catch {
    // broken text: default below
  }
  return { type: 'd30' };
}
