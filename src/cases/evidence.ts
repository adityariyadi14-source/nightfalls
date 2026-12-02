import { seedOf } from './engine';
import type { Clue, Puzzle } from './engine';

/** The kinds of evidence a clue can be hidden in; each is its own mini-game. */
export type EvidenceKind = 'cctv' | 'phone' | 'prints' | 'file' | 'note' | 'receipt' | 'tape' | 'photo' | 'ink' | 'witness' | 'shoe';
export const EVIDENCE_KINDS: EvidenceKind[] = ['cctv', 'phone', 'prints', 'file', 'note', 'receipt', 'tape', 'photo', 'ink', 'witness', 'shoe'];

/** Which kinds of evidence can tell a clue honestly. */
export function kindsFor(c: Clue): EvidenceKind[] {
  switch (c.k) {
    case 'sp': return c.yes ? ['cctv', 'shoe', 'receipt', 'photo', 'witness'] : ['cctv', 'witness', 'file'];
    case 'orPS': return ['cctv', 'witness'];
    case 'si': return c.yes ? ['prints', 'photo', 'witness'] : ['prints', 'file', 'witness'];
    case 'nor': return ['prints', 'witness'];
    case 'orSP': return ['phone', 'tape', 'witness'];
    case 'orSI': return ['file', 'tape', 'ink'];
    case 'pi': return c.yes ? ['note', 'receipt', 'photo', 'ink'] : ['file', 'ink', 'tape'];
  }
}

/** Deals the evidence out so a case mixes as many kinds as it can, the same way for everyone. */
export function dealEvidence(p: Puzzle): EvidenceKind[] {
  const used: Partial<Record<EvidenceKind, number>> = {};
  return p.clues.map((c, k) => {
    const opts = kindsFor(c);
    const r = seedOf(`ev:${p.suspects.join()}:${k}`);
    const least = Math.min(...opts.map((o) => used[o] ?? 0));
    const pool = opts.filter((o) => (used[o] ?? 0) === least);
    const kind = pool[r % pool.length];
    used[kind] = (used[kind] ?? 0) + 1;
    return kind;
  });
}
