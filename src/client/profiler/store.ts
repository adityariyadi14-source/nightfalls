import { todayKey } from '../../cases/engine';

/* Profiler's daily results on this device: kept small so the home screen can read them without loading the game. */
export type Day = { done: boolean; chain: string[]; tries: number; gaveUp?: boolean; hints?: number };
/** a case's stars: 5 for one suspect, a star less for each extra one (at least 1), half a star less for each word asked for (at least half) */
export const HINTS = 2;
export const starsOf = (chainLen: number, hints = 0, gaveUp = false) => gaveUp ? 0 : Math.max(0.5, Math.max(1, 6 - Math.max(1, chainLen)) - 0.5 * hints);
/** 4.5 reads 4,5 in Indonesian */
export const starText = (s: number) => (Number.isInteger(s) ? String(s) : String(s).replace('.', ','));
const STORE = 'nf-profiler-v1';
export const loadDays = (): Record<string, Day> => { try { return JSON.parse(localStorage.getItem(STORE) ?? '{}'); } catch { return {}; } };
export const saveDay = (key: string, d: Day) => { try { localStorage.setItem(STORE, JSON.stringify({ ...loadDays(), [key]: d })); } catch { /* private mode */ } };
export const profilerToday = (): Day | undefined => loadDays()[todayKey()];
/** the daily cases played on this device, in numbers: days finished, cases solved, all stars, the best day and 5-star days */
export function profilerTotals() {
  const days = Object.values(loadDays()).filter((d) => d && d.done);
  const stars = days.map((d) => starsOf(d.chain?.length ?? 1, d.hints ?? 0, !!d.gaveUp));
  return { days: days.length, solved: days.filter((d) => !d.gaveUp).length, stars: stars.reduce((a, s) => a + s, 0), best: Math.max(0, ...stars), perfect: stars.filter((s) => s === 5).length };
}

/* the cases this device has played (daily and practice), oldest first: practice never deals one of the last 90% */
const SEEN = 'nf-profiler-seen';
export const seenCases = (): number[] => { try { const v = JSON.parse(localStorage.getItem(SEEN) ?? '[]'); return Array.isArray(v) ? v.filter((x) => Number.isInteger(x)) : []; } catch { return []; } };
export const markSeen = (i: number) => { try { localStorage.setItem(SEEN, JSON.stringify([...seenCases().filter((x) => x !== i), i].slice(-300))); } catch { /* private mode */ } };
