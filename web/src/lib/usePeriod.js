import { useState } from 'react';
import { parsePeriod } from './savedPeriod.js';

// The chosen period is remembered on this device until the person changes it (I-62).
// `place`: 'diary' (one for the diaries of all sports) or 'compare'.
export function usePeriod(place) {
  const key = `psychosurf.period.${place}`;
  const [period, setPeriod] = useState(() => {
    try {
      return parsePeriod(window.localStorage.getItem(key), { allTime: place === 'compare' });
    } catch {
      return parsePeriod(null); // storage may be unavailable
    }
  });

  function change(next) {
    setPeriod(next);
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // ignore: the period is then remembered only while this screen is open
    }
  }

  return [period, change];
}
