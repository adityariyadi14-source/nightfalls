import { describe, expect, it } from 'vitest';
import { CLUES, check, deal, fitsAll, suspects } from './engine';
import { FILES } from './words';

describe('Profiler', () => {
  it('deals cases that narrow down and always leave a suspect', () => {
    for (let d = 0; d < 80; d++) for (const lang of ['id', 'en'] as const) {
      const cs = deal('pf:day' + d, lang);
      expect(cs.clues).toHaveLength(CLUES);
      const sizes = cs.clues.map((_, i) => suspects(cs, i).length);
      for (let i = 1; i < CLUES; i++) expect(sizes[i]).toBeLessThan(sizes[i - 1]);
      expect(sizes[CLUES - 1]).toBeGreaterThan(0);
      for (const w of suspects(cs)) expect(fitsAll(check(w, cs, CLUES - 1))).toBe(true);
    }
  });
  it('is the same case for the same day and language', () => {
    expect(deal('pf:2026-12-20', 'id')).toEqual(deal('pf:2026-12-20', 'id'));
  });
  it('knows nothing of words outside its files', () => {
    expect(check('xyzzy', deal('a', 'id'), 0)).toBeNull();
  });
  it('has no duplicate words in one category', () => {
    for (const lang of ['id', 'en'] as const) {
      const seen = new Set<string>();
      for (const e of FILES) { const k = e.cat + (lang === 'id' ? e.id : e.en); expect(seen.has(k), k).toBe(false); seen.add(k); }
    }
  });
});

import { CASE_COUNT, REPEAT_GAP, caseAt, dailyIndex, nextCase } from './engine';
describe('Profiler cases', () => {
  it('has 240 fixed cases, each with over 100 suspects at the first clue and at least one at the end', () => {
    expect(CASE_COUNT).toBe(240);
    for (let i = 0; i < CASE_COUNT; i++) { const c = caseAt(i); expect(suspects(c, 0).length).toBeGreaterThanOrEqual(100); expect(suspects(c).length).toBeGreaterThan(0); }
  });
  it('never repeats a case within 90% of the others', () => {
    const played: number[] = [];
    for (let k = 0; k < 600; k++) { const i = nextCase(played); expect(played.slice(-REPEAT_GAP)).not.toContain(i); played.push(i); }
  });
  it('gives every day of a full cycle a different daily case, and keeps the first day as it launched', () => {
    const days = new Set<number>();
    for (let d = 0; d < CASE_COUNT; d++) days.add(dailyIndex(new Date(Date.UTC(2026, 11, 20 + d)).toISOString().slice(0, 10)));
    expect(days.size).toBe(CASE_COUNT);
    expect(dailyIndex('2026-12-20')).toBe(78); // the case the first daily launched with
  });
  it('deals a category on its own without repeating within 90% of it', () => {
    for (const cat of ['place', 'science', 'play'] as const) {
      const played: number[] = [];
      for (let k = 0; k < 120; k++) { const i = nextCase(played, Math.random, [], cat); expect(caseAt(i).cat).toBe(cat); expect(played.slice(-27)).not.toContain(i); played.push(i); }
    }
  });
});
