import { describe, expect, it } from 'vitest';
import { buildTrie, drawBoard, makeBoard, solve, wordScore, SIZE } from './engine';
import { SEEDS } from './seeds';
import { WORDS } from './words';
import { buildNcView, createNcGame, ncAct, ncRemovePlayer, ncTick, NC_COUNT_MS, NC_FREEZE_MS, sanitizeNcSettings, validateNc } from './multi';

const trie = buildTrie(WORDS.split('\n'));
const seat = (id: string) => ({ id, name: id, avatar: 0, isHost: id === 'a', connected: true });
/** a path that spells a dictionary word on the board */
function pathFor(board: string[], word: string): number[] {
  const nb = (i: number) => [-1, 0, 1].flatMap((dr) => [-1, 0, 1].map((dc) => [Math.floor(i / SIZE) + dr, (i % SIZE) + dc])).filter(([r, c]) => r >= 0 && c >= 0 && r < SIZE && c < SIZE).map(([r, c]) => r * SIZE + c).filter((j) => j !== i);
  const go = (p: number[]): number[] | null => {
    if (p.length === word.length) return p;
    const next = p.length ? nb(p[p.length - 1]) : board.map((_, i) => i);
    for (const j of next) if (!p.includes(j) && board[j] === word[p.length]) { const r = go([...p, j]); if (r) return r; }
    return null;
  };
  return go([])!;
}

describe('Night Cipher rooms', () => {
  it('jumpscare mode: a miss freezes the player for 3 seconds, then words count again', () => {
    const g = createNcGame([seat('a'), seat('b')], { seconds: 60, mode: 'jumpscare' }, 0, [], () => 0);
    ncTick(g, NC_COUNT_MS);
    const t = NC_COUNT_MS;
    const word = solve(g.board, trie)[0];
    const path = pathFor(g.board, word);
    expect(ncAct(g, 'a', { a: 'miss' }, t)).toBeNull();
    expect(g.players[0].frozenUntil).toBe(t + NC_FREEZE_MS);
    expect(ncAct(g, 'a', { a: 'miss' }, t + 100)).toBeNull(); // no stacking while frozen
    expect(g.players[0].frozenUntil).toBe(t + NC_FREEZE_MS);
    expect(ncAct(g, 'a', { a: 'word', path }, t + 1000)).toMatch(/Frozen/);
    expect(ncAct(g, 'b', { a: 'word', path }, t + 1000)).toBeNull(); // the others play on
    expect(ncAct(g, 'a', { a: 'word', path }, t + NC_FREEZE_MS)).toBeNull();
    expect(buildNcView(g, 'b').players.find((p) => p.id === 'a')!.scares).toBe(1);
    // classic mode ignores misses
    const c = createNcGame([seat('a'), seat('b')], { seconds: 60 }, 0, [], () => 0);
    ncTick(c, NC_COUNT_MS);
    ncAct(c, 'a', { a: 'miss' }, NC_COUNT_MS);
    expect(c.players[0].frozenUntil).toBeUndefined();
  });

  it('only uses seeds whose first board is the same rich board solo would make', () => {
    for (const s of SEEDS.slice(0, 20)) {
      expect(makeBoard(s, trie).board).toEqual(drawBoard(s));
      expect(solve(drawBoard(s), trie).length).toBeGreaterThanOrEqual(60);
    }
  });

  it('counts down, scores words once per player, and ends on the clock', () => {
    const g = createNcGame([seat('a'), seat('b')], { seconds: 60 }, 1000, [], () => 0);
    expect(g.phase).toBe('count');
    expect(buildNcView(g, 'a').board.every((l) => l === '')).toBe(true);
    const word = solve(g.board, trie)[0];
    const path = pathFor(g.board, word);
    expect(ncAct(g, 'a', { a: 'word', path }, 1500)).toMatch(/not open/);
    const t = 1000 + NC_COUNT_MS;
    expect(ncAct(g, 'a', { a: 'word', path }, t)).toBeNull();
    expect(ncAct(g, 'a', { a: 'word', path }, t + 1)).toBeNull(); // a double send counts once
    expect(ncAct(g, 'b', { a: 'word', path }, t + 2)).toBeNull(); // the other player can score it too
    expect(g.players[0].score).toBe(wordScore(word.length));
    expect(g.players[1].score).toBe(wordScore(word.length));
    // a tie goes to whoever got there first
    expect(buildNcView(g, 'b').players[0].id).toBe('a');
    // others' words stay hidden until the end
    const v = buildNcView(g, 'a');
    expect(v.players.find((p) => p.id === 'a')!.found).toEqual([word]);
    expect(v.players.find((p) => p.id === 'b')!.found).toBeNull();
    expect(ncTick(g, t + 60_000)).toBe(true);
    expect(g.phase).toBe('gameOver');
    expect(buildNcView(g, 'a').players.find((p) => p.id === 'b')!.found).toEqual([word]);
    expect(ncAct(g, 'a', { a: 'word', path }, t + 60_001)).toMatch(/Time/);
  });

  it('turns away broken paths and words that are not in the codebook', () => {
    const g = createNcGame([seat('a'), seat('b')], { seconds: 60 }, 0, [], () => 0.5);
    ncTick(g, NC_COUNT_MS);
    expect(ncAct(g, 'a', { a: 'word', path: [0, 12, 24] }, NC_COUNT_MS)).toMatch(/joined/);
    expect(ncAct(g, 'a', { a: 'word', path: [0, 1] }, NC_COUNT_MS)).toMatch(/3 letters/);
    expect(g.players[0].score).toBe(0);
  });

  it('keeps settings in range, checks player counts and avoids recent boards', () => {
    expect(sanitizeNcSettings({ seconds: 120 }, { seconds: 999 })).toEqual({ seconds: 120, mode: 'classic' });
    expect(sanitizeNcSettings({ seconds: 120 }, { seconds: 60 })).toEqual({ seconds: 60, mode: 'classic' });
    expect(sanitizeNcSettings({ seconds: 120 }, { mode: 'jumpscare' })).toEqual({ seconds: 120, mode: 'jumpscare' });
    expect(sanitizeNcSettings({ seconds: 120, mode: 'jumpscare' }, { mode: 'nope' as never })).toEqual({ seconds: 120, mode: 'jumpscare' });
    expect(validateNc(1)).toMatch(/at least/);
    expect(validateNc(9)).toMatch(/at most/);
    expect(validateNc(4)).toBeNull();
    const g = createNcGame([seat('a'), seat('b')], { seconds: 60 }, 0, [SEEDS[0]], () => 0);
    expect(g.seed).not.toBe(SEEDS[0]);
    ncRemovePlayer(g, 'a'); ncRemovePlayer(g, 'b');
    expect(g.phase).toBe('gameOver');
  });
});
