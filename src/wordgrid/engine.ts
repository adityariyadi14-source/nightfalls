/**
 * Night Cipher (Sandi Malam): a board of letters, words traced through neighbouring tiles in any of the eight
 * directions, each tile used once per word, against the clock. Longer words score far more.
 * Pure TypeScript: no DOM.
 */

export const SIZE = 5;
export const MIN_LEN = 3;
/** round lengths a player can pick, in seconds; 2 minutes unless they choose */
export const ROUNDS = [60, 120, 180] as const;
export const DEFAULT_ROUND = 120;

/** points for a word of `n` letters: 3 → 100, 4 → 200, 5 → 400, 6 → 700, 7 → 1,100, 8 → 1,600, then +600 a letter */
export function wordScore(n: number): number {
  const table = [0, 0, 0, 100, 200, 400, 700, 1100, 1600];
  return n < MIN_LEN ? 0 : n <= 8 ? table[n] : 1600 + (n - 8) * 600;
}

/* Letters drawn by how often they open and fill Indonesian words, vowels kept plentiful. */
const WEIGHTS: [string, number][] = [
  ['a', 17], ['i', 8], ['u', 6], ['e', 7], ['o', 3],
  ['n', 9], ['r', 5], ['k', 5], ['t', 5], ['s', 5], ['m', 4], ['l', 4], ['g', 4], ['p', 3], ['b', 3], ['d', 3], ['h', 3],
  ['j', 1.2], ['y', 1], ['c', 1], ['w', 1], ['f', 0.3], ['z', 0.2], ['v', 0.2]
];
const VOWELS = new Set(['a', 'i', 'u', 'e', 'o']);
const TOTAL = WEIGHTS.reduce((a, [, w]) => a + w, 0);

/** a small seeded random number generator (mulberry32) */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(r: () => number): string {
  let x = r() * TOTAL;
  for (const [l, w] of WEIGHTS) { x -= w; if (x <= 0) return l; }
  return 'a';
}

/** a SIZE×SIZE board, row by row, with at least 8 vowels and no letter more than four times */
function rawBoard(r: () => number): string[] {
  for (;;) {
    const b = Array.from({ length: SIZE * SIZE }, () => pick(r));
    const vowels = b.filter((l) => VOWELS.has(l)).length;
    const counts = new Map<string, number>();
    for (const l of b) counts.set(l, (counts.get(l) ?? 0) + 1);
    if (vowels >= 8 && vowels <= 13 && Math.max(...counts.values()) <= 4) return b;
  }
}

// ---------------------------------------------------------------- dictionary
export interface Trie { end?: boolean; c: Record<string, Trie> }
export function buildTrie(words: Iterable<string>): Trie {
  const root: Trie = { c: {} };
  for (const w of words) {
    let n = root;
    for (const ch of w) n = n.c[ch] ??= { c: {} };
    n.end = true;
  }
  return root;
}

/** the neighbours of a tile, the eight around it */
export function neighbours(i: number): number[] {
  const r = Math.floor(i / SIZE), c = i % SIZE, out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE) out.push(rr * SIZE + cc);
  }
  return out;
}
const NB = Array.from({ length: SIZE * SIZE }, (_, i) => neighbours(i));
export const adjacent = (a: number, b: number) => NB[a].includes(b);

/** whether a list of tiles is a path: each next to the one before, none used twice */
export function isPath(path: number[]): boolean {
  if (new Set(path).size !== path.length) return false;
  return path.every((t, k) => t >= 0 && t < SIZE * SIZE && (k === 0 || adjacent(path[k - 1], t)));
}
export const wordOf = (board: string[], path: number[]) => path.map((i) => board[i]).join('');

/** every dictionary word on the board, longest first */
export function solve(board: string[], trie: Trie): string[] {
  const found = new Set<string>();
  const used = new Array(board.length).fill(false);
  const go = (i: number, node: Trie, word: string) => {
    const next = node.c[board[i]];
    if (!next) return;
    const w = word + board[i];
    if (next.end && w.length >= MIN_LEN) found.add(w);
    used[i] = true;
    for (const j of NB[i]) if (!used[j]) go(j, next, w);
    used[i] = false;
  };
  for (let i = 0; i < board.length; i++) go(i, trie, '');
  return [...found].sort((a, b) => b.length - a.length || a.localeCompare(b));
}

/** the first board a seed draws (for seeds known to be good: see seeds.ts) */
export const drawBoard = (seed: number) => rawBoard(rng(seed));

/** A board with plenty to find: boards are drawn from the seed until one holds at least `min` words and a word of
 *  six letters or more (after 40 draws the richest one is kept). */
export function makeBoard(seed: number, trie: Trie, min = 45): { board: string[]; words: string[] } {
  const r = rng(seed);
  let best: { board: string[]; words: string[] } | null = null;
  for (let k = 0; k < 40; k++) {
    const board = rawBoard(r);
    const words = solve(board, trie);
    if (!best || words.length > best.words.length) best = { board, words };
    if (words.length >= min && words[0]?.length >= 6) return { board, words };
  }
  return best!;
}

/** the seed of the day's board, the same for everyone on that date (YYYY-MM-DD) */
export function daySeed(day: string): number {
  let h = 2166136261;
  for (const ch of `night-cipher:${day}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** the result of tracing a path: a new word and its points, one already found, too short, or not a word */
export type Try = { ok: true; word: string; points: number } | { ok: false; word: string; why: 'short' | 'found' | 'unknown' | 'path' };
export function tryPath(board: string[], path: number[], dict: Set<string>, found: Set<string>): Try {
  const word = wordOf(board, path);
  if (!isPath(path)) return { ok: false, word, why: 'path' };
  if (word.length < MIN_LEN) return { ok: false, word, why: 'short' };
  if (found.has(word)) return { ok: false, word, why: 'found' };
  if (!dict.has(word)) return { ok: false, word, why: 'unknown' };
  return { ok: true, word, points: wordScore(word.length) };
}
