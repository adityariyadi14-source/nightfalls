import { describe, expect, it } from 'vitest';
import { clueText, countSolutions, culpritOf, dailyPuzzle, holds, SIZE } from './engine';
import { CHAPTERS, chapterPuzzle } from './story';
import { dealEvidence, EVIDENCE_KINDS, kindsFor } from './evidence';

describe('Case of the Day', () => {
  it('every story chapter has exactly one answer, and it is the written one', () => {
    for (const ch of CHAPTERS) {
      const p = chapterPuzzle(ch);
      const n = ch.suspects.length;
      expect(countSolutions(n, p.clues)).toBe(1);
      expect(p.clues.every((c) => holds(c, ch.place, ch.item))).toBe(true);
      // the written solution is a proper one-to-one arrangement
      expect(new Set(ch.place).size).toBe(n);
      expect(new Set(ch.item).size).toBe(n);
    }
    // the story's culprits
    expect(CHAPTERS.map((ch) => ch.suspects[culpritOf(chapterPuzzle(ch))])).toEqual(['Iris', 'Dodi', 'Rook', 'Bram', 'Lena', 'Gideon']);
  });

  it('daily cases are unique, the same for everyone, and harder each level', () => {
    for (const date of ['2026-11-28', '2026-11-29', '2027-01-01', '2027-02-14']) {
      for (const d of ['normal', 'hard', 'nightmare'] as const) {
        const p = dailyPuzzle(date, d);
        expect(p.suspects.length).toBe(SIZE[d]);
        expect(countSolutions(SIZE[d], p.clues)).toBe(1);
        expect(dailyPuzzle(date, d).clues).toEqual(p.clues); // deterministic
        if (d === 'nightmare') expect(p.clues.some((c) => (c.k === 'sp' || c.k === 'si') && c.yes)).toBe(false); // no direct facts
        expect(clueText(p, p.clues[0], 'id').length).toBeGreaterThan(5);
      }
    }
  });

  it('evidence is dealt deterministically, honestly, and every kind turns up', () => {
    const seen = new Set<string>();
    const puzzles = [...CHAPTERS.map((ch) => chapterPuzzle(ch))];
    for (const date of ['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01']) for (const d of ['normal', 'hard', 'nightmare'] as const) puzzles.push(dailyPuzzle(date, d));
    for (const p of puzzles) {
      const kinds = dealEvidence(p);
      expect(dealEvidence(p)).toEqual(kinds);
      kinds.forEach((k, i) => { expect(kindsFor(p.clues[i])).toContain(k); seen.add(k); });
    }
    expect([...seen].sort()).toEqual([...EVIDENCE_KINDS].sort());
  });
});
