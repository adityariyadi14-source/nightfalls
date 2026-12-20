import { todayKey } from '../../cases/engine';

/* Profiler's daily results on this device: kept small so the home screen can read them without loading the game. */
export type Day = { done: boolean; chain: string[]; tries: number; gaveUp?: boolean };
const STORE = 'nf-profiler-v1';
export const loadDays = (): Record<string, Day> => { try { return JSON.parse(localStorage.getItem(STORE) ?? '{}'); } catch { return {}; } };
export const saveDay = (key: string, d: Day) => { try { localStorage.setItem(STORE, JSON.stringify({ ...loadDays(), [key]: d })); } catch { /* private mode */ } };
export const profilerToday = (): Day | undefined => loadDays()[todayKey()];

/* the cases this device has played (daily and practice), oldest first: practice never deals one of the last 135 */
const SEEN = 'nf-profiler-seen';
export const seenCases = (): number[] => { try { const v = JSON.parse(localStorage.getItem(SEEN) ?? '[]'); return Array.isArray(v) ? v.filter((x) => Number.isInteger(x)) : []; } catch { return []; } };
export const markSeen = (i: number) => { try { localStorage.setItem(SEEN, JSON.stringify([...seenCases().filter((x) => x !== i), i].slice(-150))); } catch { /* private mode */ } };
