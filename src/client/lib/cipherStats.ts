import { getPrefs, setPrefs } from './prefs';

/* Night Cipher's counters for the achievements. Kept in the save (and synced), each only ever goes up. */
export type CipherStat = 'plays' | 'words' | 'best' | 'days' | 'room' | 'roomWins' | 'scares';
export type CipherStats = Record<CipherStat, number>;

export function cipherStats(): CipherStats {
  return { plays: 0, words: 0, best: 0, days: 0, room: 0, roomWins: 0, scares: 0, ...(getPrefs().cipher ?? {}) };
}

/** add to the counters; `best` is kept as the highest score, not added */
export function noteCipher(add: Partial<Omit<CipherStats, 'best'>>, best = 0) {
  const s = cipherStats();
  const next: CipherStats = { ...s, best: Math.max(s.best, best) };
  for (const [k, v] of Object.entries(add) as [CipherStat, number][]) next[k] = s[k] + Math.max(0, v || 0);
  setPrefs({ cipher: next });
}
