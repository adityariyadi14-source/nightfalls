import { describe, expect, it } from 'vitest';
import { SIZE, adjacent, buildTrie, daySeed, isPath, makeBoard, solve, tryPath, wordScore } from './engine';
import { WORDS } from './words';

const list = WORDS.split('\n');
const dict = new Set(list);
const trie = buildTrie(list);

describe('Night Cipher', () => {
  it('scores longer words far higher', () => {
    expect([2, 3, 4, 5, 6, 7, 8, 9, 10].map(wordScore)).toEqual([0, 100, 200, 400, 700, 1100, 1600, 2200, 2800]);
  });
  it('joins tiles in all eight directions, one step at a time, each tile once', () => {
    expect(adjacent(0, 1) && adjacent(0, SIZE) && adjacent(0, SIZE + 1)).toBe(true);
    expect(adjacent(0, 2)).toBe(false);
    expect(adjacent(SIZE - 1, SIZE)).toBe(false); // no wrapping round the edge
    expect(isPath([0, 6, 12, 18, 24])).toBe(true); // the diagonal
    expect(isPath([0, 1, 0])).toBe(false);
    expect(isPath([0, 2])).toBe(false);
  });
  it('has a real Indonesian word list, and no crude words', () => {
    expect(list.length).toBeGreaterThan(25000);
    for (const w of ['rumah', 'malam', 'bulan', 'kata', 'sandi']) expect(dict.has(w)).toBe(true);
    expect(dict.has('kontol')).toBe(false);
  });
  it('deals the same rich board to everyone on a day, and finds every word on it', () => {
    const a = makeBoard(daySeed('2026-12-22'), trie), b = makeBoard(daySeed('2026-12-22'), trie);
    expect(a.board).toEqual(b.board);
    expect(a.board).toHaveLength(SIZE * SIZE);
    expect(a.words.length).toBeGreaterThanOrEqual(45);
    expect(a.words[0].length).toBeGreaterThanOrEqual(6);
    expect(makeBoard(daySeed('2026-12-23'), trie).board).not.toEqual(a.board);
  });
  it('accepts a traced word once and rejects the rest', () => {
    const board = 'rumahxxxxxxxxxxxxxxxxxxxx'.split('');
    const found = new Set<string>();
    const r = tryPath(board, [0, 1, 2, 3, 4], dict, found);
    expect(r).toEqual({ ok: true, word: 'rumah', points: 400 });
    found.add('rumah');
    expect(tryPath(board, [0, 1, 2, 3, 4], dict, found)).toMatchObject({ ok: false, why: 'found' });
    expect(tryPath(board, [0, 1], dict, found)).toMatchObject({ ok: false, why: 'short' });
    expect(tryPath(board, [5, 6, 7], dict, found)).toMatchObject({ ok: false, why: 'unknown' });
    expect(solve(board, trie)).toContain('rumah');
  });
});
