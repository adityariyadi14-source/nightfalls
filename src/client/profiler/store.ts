import { todayKey } from '../../cases/engine';

/* Profiler's daily results on this device: kept small so the home screen can read them without loading the game. */
export type Day = { done: boolean; chain: string[]; tries: number; gaveUp?: boolean };
const STORE = 'nf-profiler-v1';
export const loadDays = (): Record<string, Day> => { try { return JSON.parse(localStorage.getItem(STORE) ?? '{}'); } catch { return {}; } };
export const saveDay = (key: string, d: Day) => { try { localStorage.setItem(STORE, JSON.stringify({ ...loadDays(), [key]: d })); } catch { /* private mode */ } };
export const profilerToday = (): Day | undefined => loadDays()[todayKey()];
