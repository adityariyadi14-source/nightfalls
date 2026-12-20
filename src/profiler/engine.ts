import { FILES, type Cat, type Entry } from './words';
import { CASES } from './cases';

/* Profiler: each case is five clues about one kind of thing. Name a suspect that fits the first clue; every new clue
 * is stricter, and your suspect has to fit all of them so far or you name a new one. Cases are dealt from the files by
 * a seeded generator, so a day's case is the same for everyone who plays in the same language. */

export type Lang = 'id' | 'en';
export type Clue =
  | { k: 'cat'; cat: Cat }
  | { k: 'tag'; tag: string }
  | { k: 'start' | 'end' | 'has' | 'not'; l: string }
  | { k: 'min' | 'max' | 'len'; n: number };
export type Case = { cat: Cat; clues: Clue[]; lang: Lang };
export const CLUES = 5;

export const norm = (w: string) => w.trim().toLowerCase().replace(/\s+/g, ' ');
const letters = (w: string) => w.replace(/[^a-z]/g, '');
const word = (e: Entry, lang: Lang) => (lang === 'id' ? e.id : e.en);

function letterOk(c: Clue, w: string): boolean {
  const s = letters(w);
  switch (c.k) {
    case 'start': return s.startsWith(c.l);
    case 'end': return s.endsWith(c.l);
    case 'has': return s.includes(c.l);
    case 'not': return !s.includes(c.l);
    case 'min': return s.length >= c.n;
    case 'max': return s.length <= c.n;
    case 'len': return s.length === c.n;
    default: return true;
  }
}
const entryOk = (e: Entry, w: string, cat: Cat, c: Clue) => c.k === 'cat' ? e.cat === c.cat : e.cat === cat && (c.k === 'tag' ? e.tags.has(c.tag) : letterOk(c, w));

/** the entries the files hold for a word in this language (none: we don't know that suspect) */
export const known = (w: string, lang: Lang) => FILES.filter((e) => word(e, lang) === norm(w));

/** for each clue so far, does this suspect fit it? `null` when the files don't know the word */
export function check(w: string, cs: Case, upTo: number): boolean[] | null {
  const es = known(w, cs.lang);
  if (!es.length) return null;
  const clues = cs.clues.slice(0, upTo + 1);
  // the suspect is judged by the one entry of it that fits best, so ayam the food and ayam the animal never mix
  let best: boolean[] = clues.map(() => false);
  for (const e of es) {
    const r = clues.map((c) => entryOk(e, norm(w), cs.cat, c));
    if (r.filter(Boolean).length > best.filter(Boolean).length) best = r;
  }
  return best;
}
export const fitsAll = (r: boolean[] | null) => !!r && r.every(Boolean);

/** every suspect in the files that fits all of the first `upTo + 1` clues */
export function suspects(cs: Case, upTo = CLUES - 1): string[] {
  const out = new Set<string>();
  for (const e of FILES) if (e.cat === cs.cat) { const w = word(e, cs.lang); if (cs.clues.slice(0, upTo + 1).every((c) => entryOk(e, w, cs.cat, c))) out.add(w); }
  return [...out].sort();
}

/* ---------------------------------------------------------------- dealing a case */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const CATS: Cat[] = ['food', 'animal', 'object', 'place', 'science', 'play'];
const ALPHA = 'abcdefghijklmnopqrstuvwxyz';

/** deal a case from a seed: each clue keeps some, not all, of the suspects still standing, and at least one survives */
/** `pattern`: which kind of clue each of clues 2 to 5 is (default: tag, letter, tag, either) */
export function deal(seed: string, lang: Lang, pattern?: ('tag' | 'letter' | 'any')[], only?: Cat): Case {
  const r = rng(hash(seed + '|' + lang));
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  for (let attempt = 0; attempt < 40; attempt++) {
    const cat = only ?? CATS[Math.floor(r() * CATS.length)];
    let pool = [...new Map(FILES.filter((e) => e.cat === cat).map((e) => [word(e, lang) + e.cat, e])).values()];
    const clues: Clue[] = [{ k: 'cat', cat }];
    const tags = [...new Set(pool.flatMap((e) => [...e.tags]))];
    let ok = true;
    for (let step = 1; step < CLUES; step++) {
      const last = step === CLUES - 1;
      const want = pattern?.[step - 1] ?? (step === 1 || step === 3 ? 'tag' : step === 2 ? 'letter' : 'any');
      const kind: 'tag' | 'letter' = want === 'any' ? (r() < 0.5 ? 'tag' : 'letter') : want;
      const options: Clue[] = kind === 'tag'
        ? tags.filter((tag) => !clues.some((c) => c.k === 'tag' && c.tag === tag)).map((tag) => ({ k: 'tag', tag }))
        : [...[...ALPHA].flatMap((l) => (['start', 'end', 'has', 'not'] as const).map((k) => ({ k, l }) as Clue)),
           ...[4, 5, 6, 7].flatMap((n) => (['min', 'max', 'len'] as const).map((k) => ({ k, n }) as Clue))]
          .filter((c) => !clues.some((d) => d.k === c.k));
      const size = pool.length;
      const lo = last ? 1 : Math.max(2, Math.ceil(size * 0.2)), hi = last ? Math.min(4, size - 1) : Math.floor(size * 0.75);
      const fit = options.map((c) => ({ c, keep: pool.filter((e) => entryOk(e, word(e, lang), cat, c)) })).filter((o) => o.keep.length >= lo && o.keep.length <= hi);
      if (!fit.length) { ok = false; break; }
      const o = pick(fit);
      clues.push(o.c); pool = o.keep;
    }
    if (ok) return { cat, clues, lang };
  }
  return { cat: 'food', clues: [{ k: 'cat', cat: 'food' }, { k: 'tag', tag: 'fruit' }, { k: 'tag', tag: 'tree' }, { k: 'tag', tag: 'pit' }, { k: 'tag', tag: 'red' }], lang };
}

/* ---------------------------------------------------------------- the fixed cases (150, then 90 more in 25.8) */

export const CASE_COUNT = CASES.length;
/** a case comes back only after this many others: 90% of the pool (216 of 240) */
export const REPEAT_GAP = Math.floor(CASE_COUNT * 0.9);
export const caseAt = (i: number): Case => { const clues = CASES[((i % CASE_COUNT) + CASE_COUNT) % CASE_COUNT]; return { cat: (clues[0] as { k: 'cat'; cat: Cat }).cat, clues, lang: 'id' }; };

/** the daily case, the same for everyone, a step a day through every case, so a case returns CASE_COUNT days later.
 * The first 150 keep the shuffle they launched with (so day one stays day one); the newer cases are shuffled on their
 * own and spread evenly between them. */
const shuffled = (from: number, to: number, seed: string) => {
  const r = rng(hash(seed));
  const a = Array.from({ length: to - from }, (_, i) => from + i);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const FIRST_BATCH = 150;
const DAILY_ORDER = (() => {
  const old = shuffled(0, FIRST_BATCH, 'pf-daily-order');
  const fresh = shuffled(FIRST_BATCH, CASE_COUNT, 'pf-daily-order-2');
  const rest = old.slice(1).map((i, k) => ({ i, at: (k + 1) / old.length }));
  const add = fresh.map((i, k) => ({ i, at: (k + 0.5) / fresh.length }));
  return [old[0], ...[...rest, ...add].sort((a, b) => a.at - b.at).map((x) => x.i)];
})();
export function dailyIndex(dateKey: string): number {
  const day = Math.round((new Date(dateKey + 'T00:00:00Z').getTime() - Date.UTC(2026, 11, 20)) / 86400000);
  return DAILY_ORDER[((day % CASE_COUNT) + CASE_COUNT) % CASE_COUNT];
}
/** the case numbers of one category */
export const casesOf = (cat: Cat) => Array.from({ length: CASE_COUNT }, (_, i) => i).filter((i) => caseAt(i).cat === cat);
/** a case for practice or a room: never one of the last 90% played (`recent`, oldest first), and not `avoid`.
 * With `cat`, only that category's cases, and the 90% counts within it. */
export function nextCase(recent: number[], rand: () => number = Math.random, avoid: number[] = [], cat?: Cat): number {
  const all = cat ? casesOf(cat) : Array.from({ length: CASE_COUNT }, (_, i) => i);
  const inAll = new Set(all);
  const gap = cat ? Math.floor(all.length * 0.9) : REPEAT_GAP;
  const mine = recent.filter((i) => inAll.has(i)).slice(-gap);
  const blocked = new Set([...mine, ...avoid]);
  const open = all.filter((i) => !blocked.has(i));
  const pool = open.length ? open : all.filter((i) => !mine.includes(i));
  return (pool.length ? pool : all.length ? all : [0])[Math.floor(rand() * Math.max(1, pool.length))];
}
