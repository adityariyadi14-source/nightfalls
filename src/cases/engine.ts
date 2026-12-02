/**
 * Case of the Day: logic-grid detective puzzles.
 * Every suspect was in exactly one place and held exactly one item. The clues pin it down to one
 * answer; the holder of the murder item is the culprit. Puzzles are generated from a seed, and the
 * generator enumerates every possible arrangement to make sure exactly one fits the clues.
 * Pure TypeScript: no DOM.
 */

export type Difficulty = 'normal' | 'hard' | 'nightmare';
export type Lang = 'id' | 'en';
export interface Named { en: string; id: string }

export type Clue =
  | { k: 'sp'; s: number; p: number; yes: boolean } // suspect was / was not in place
  | { k: 'si'; s: number; i: number; yes: boolean } // suspect had / did not have item
  | { k: 'pi'; p: number; i: number; yes: boolean } // item was / was not in place
  | { k: 'orSP'; s: number; p1: number; p2: number } // suspect was in p1 or p2
  | { k: 'orSI'; s1: number; s2: number; i: number } // s1 or s2 had item
  | { k: 'orPS'; p: number; s1: number; s2: number } // s1 or s2 was in place
  | { k: 'nor'; s1: number; s2: number; i: number }; // neither s1 nor s2 had item

export interface Puzzle {
  suspects: string[];
  places: Named[];
  items: Named[];
  /** solution: place and item index for every suspect */
  place: number[];
  item: number[];
  /** the murder item: whoever held it is the culprit */
  weapon: number;
  clues: Clue[];
}

// ------------------------------------------------------------------ rng
export function seedOf(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function rngOf(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = <T>(a: T[], r: () => number) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ------------------------------------------------------------------ solver
function perms(n: number): number[][] {
  if (n === 1) return [[0]];
  const out: number[][] = [];
  for (const p of perms(n - 1)) for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  return out;
}
const PERMS: Record<number, number[][]> = {};
const permsOf = (n: number) => (PERMS[n] ??= perms(n));

/** Does an arrangement (place[s], item[s]) satisfy a clue? */
export function holds(c: Clue, place: number[], item: number[]): boolean {
  switch (c.k) {
    case 'sp': return (place[c.s] === c.p) === c.yes;
    case 'si': return (item[c.s] === c.i) === c.yes;
    case 'pi': { const s = item.indexOf(c.i); return (place[s] === c.p) === c.yes; }
    case 'orSP': return place[c.s] === c.p1 || place[c.s] === c.p2;
    case 'orSI': return item[c.s1] === c.i || item[c.s2] === c.i;
    case 'orPS': return place[c.s1] === c.p || place[c.s2] === c.p;
    case 'nor': return item[c.s1] !== c.i && item[c.s2] !== c.i;
  }
}

/** How many arrangements fit all the clues (stops counting at `cap`). */
export function countSolutions(n: number, clues: Clue[], cap = 2): number {
  let found = 0;
  const P = permsOf(n);
  // split: clues that only need places can prune before trying items
  const placeOnly: Clue[] = clues.filter((c) => c.k === "sp" || c.k === "orSP" || c.k === "orPS");
  const rest = clues.filter((c) => !placeOnly.includes(c));
  for (const place of P) {
    if (!placeOnly.every((c) => holds(c, place, place))) continue;
    for (const item of P) {
      if (rest.every((c) => holds(c, place, item))) { if (++found >= cap) return found; }
    }
  }
  return found;
}

// ------------------------------------------------------------------ generator
const WEIGHTS: Record<Difficulty, Partial<Record<Clue['k'] | 'sp+' | 'si+' | 'pi+', number>>> = {
  normal: { 'sp+': 3, 'si+': 3, 'pi+': 2, sp: 3, si: 3, pi: 2 },
  hard: { 'sp+': 0.5, 'si+': 0.5, 'pi+': 2, sp: 4, si: 4, pi: 3, orSP: 2, orSI: 2 },
  nightmare: { sp: 4, si: 4, pi: 3, orSP: 3, orSI: 3, orPS: 3, nor: 3 },
};

function randomClue(n: number, place: number[], item: number[], d: Difficulty, r: () => number): Clue {
  const w = WEIGHTS[d];
  const keys = Object.keys(w) as (keyof typeof w)[];
  const total = keys.reduce((a, k) => a + (w[k] ?? 0), 0);
  let x = r() * total;
  let k = keys[0];
  for (const kk of keys) { x -= w[kk] ?? 0; if (x < 0) { k = kk; break; } }
  const pick = (m: number, not?: number) => { let v = Math.floor(r() * m); if (v === not) v = (v + 1 + Math.floor(r() * (m - 1))) % m; return v; };
  const s = Math.floor(r() * n);
  const s2 = pick(n, s);
  const itemOwner = (i: number) => item.indexOf(i);
  switch (k) {
    case 'sp+': return { k: 'sp', s, p: place[s], yes: true };
    case 'si+': return { k: 'si', s, i: item[s], yes: true };
    case 'pi+': { const i = Math.floor(r() * n); return { k: 'pi', p: place[itemOwner(i)], i, yes: true }; }
    case 'sp': return { k: 'sp', s, p: pick(n, place[s]), yes: false };
    case 'si': return { k: 'si', s, i: pick(n, item[s]), yes: false };
    case 'pi': { const i = Math.floor(r() * n); return { k: 'pi', p: pick(n, place[itemOwner(i)]), i, yes: false }; }
    case 'orSP': { const wrong = pick(n, place[s]); return r() < 0.5 ? { k: 'orSP', s, p1: place[s], p2: wrong } : { k: 'orSP', s, p1: wrong, p2: place[s] }; }
    case 'orSI': { const i = item[s]; return r() < 0.5 ? { k: 'orSI', s1: s, s2, i } : { k: 'orSI', s1: s2, s2: s, i }; }
    case 'orPS': { const p = place[s]; return r() < 0.5 ? { k: 'orPS', p, s1: s, s2 } : { k: 'orPS', p, s1: s2, s2: s }; }
    case 'nor': { let i = Math.floor(r() * n); let guard = 0; while ((item[s] === i || item[s2] === i) && guard++ < 10) i = Math.floor(r() * n); return { k: 'nor', s1: s, s2, i }; }
  }
  return { k: 'sp', s, p: place[s], yes: true };
}

const key = (c: Clue) => JSON.stringify(c);

/** Clues that make exactly the given arrangement the only answer. */
export function makeClues(n: number, place: number[], item: number[], d: Difficulty, r: () => number): Clue[] {
  const clues: Clue[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (countSolutions(n, clues) !== 1 && guard++ < 400) {
    const c = randomClue(n, place, item, d, r);
    if (seen.has(key(c)) || !holds(c, place, item)) continue;
    seen.add(key(c));
    clues.push(c);
  }
  // fall back to direct facts if the random clues ever stall
  for (let s = 0; countSolutions(n, clues) !== 1 && s < n; s++) clues.push({ k: 'sp', s, p: place[s], yes: true }, { k: 'si', s, i: item[s], yes: true });
  // hard and nightmare: drop every clue that is not needed
  if (d !== 'normal') {
    for (let i = clues.length - 1; i >= 0; i--) {
      const without = clues.filter((_, k) => k !== i);
      if (countSolutions(n, without) === 1) clues.splice(i, 1);
    }
  }
  return shuffle(clues, r);
}

export const SIZE: Record<Difficulty, number> = { normal: 3, hard: 4, nightmare: 5 };

// ------------------------------------------------------------------ pools for daily cases
export const SUSPECT_POOL = ['Vera', 'Marco', 'Iris', 'Dodi', 'Lena', 'Rook', 'Sari', 'Bram', 'Mira', 'Tomas', 'Nadia', 'Felix', 'Ayu', 'Gilang', 'Hana', 'Oscar', 'Putri', 'Rafi', 'Clara', 'Joko'];
export const PLACE_POOL: Named[] = [
  { en: 'Library', id: 'Perpustakaan' }, { en: 'Kitchen', id: 'Dapur' }, { en: 'Garden', id: 'Taman' }, { en: 'Cellar', id: 'Gudang bawah tanah' }, { en: 'Ballroom', id: 'Ruang dansa' },
  { en: 'Study', id: 'Ruang kerja' }, { en: 'Rooftop', id: 'Atap' }, { en: 'Garage', id: 'Garasi' }, { en: 'Chapel', id: 'Kapel' }, { en: 'Harbor', id: 'Pelabuhan' },
  { en: 'Clock tower', id: 'Menara jam' }, { en: 'Greenhouse', id: 'Rumah kaca' }, { en: 'Train station', id: 'Stasiun' }, { en: 'Theater', id: 'Teater' }, { en: 'Bakery', id: 'Toko roti' },
];
export const ITEM_POOL: Named[] = [
  { en: 'Rope', id: 'Tali' }, { en: 'Candlestick', id: 'Kandil' }, { en: 'Poison vial', id: 'Botol racun' }, { en: 'Revolver', id: 'Revolver' }, { en: 'Wrench', id: 'Kunci inggris' },
  { en: 'Knife', id: 'Pisau' }, { en: 'Umbrella', id: 'Payung' }, { en: 'Pocket watch', id: 'Jam saku' }, { en: 'Lantern', id: 'Lentera' }, { en: 'Letter', id: 'Surat' },
  { en: 'Silver key', id: 'Kunci perak' }, { en: 'Shovel', id: 'Sekop' }, { en: 'Camera', id: 'Kamera' }, { en: 'Teacup', id: 'Cangkir teh' }, { en: 'Scarf', id: 'Syal' },
];

/** Today's date in the player's own time zone, e.g. "2026-11-28". */
export function todayKey(now = new Date()) {
  const y = now.getFullYear(), m = String(now.getMonth() + 1).padStart(2, '0'), d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** The daily case: the same for everyone on the same date and difficulty. */
export function dailyPuzzle(date: string, d: Difficulty): Puzzle {
  const r = rngOf(seedOf(`cotd:${date}:${d}`));
  const n = SIZE[d];
  const suspects = shuffle(SUSPECT_POOL, r).slice(0, n);
  const places = shuffle(PLACE_POOL, r).slice(0, n);
  const items = shuffle(ITEM_POOL, r).slice(0, n);
  const place = shuffle([...Array(n).keys()], r);
  const item = shuffle([...Array(n).keys()], r);
  const weapon = Math.floor(r() * n);
  return { suspects, places, items, place, item, weapon, clues: makeClues(n, place, item, d, r) };
}

// ------------------------------------------------------------------ words
const L = (lang: Lang, x: Named) => x[lang];
export function clueText(p: Puzzle, c: Clue, lang: Lang): string {
  const S = (i: number) => p.suspects[i];
  const P = (i: number) => L(lang, p.places[i]);
  const I = (i: number) => L(lang, p.items[i]);
  const id = lang === 'id';
  switch (c.k) {
    case 'sp': return c.yes ? (id ? `${S(c.s)} ada di ${P(c.p)}.` : `${S(c.s)} was in the ${P(c.p)}.`) : (id ? `${S(c.s)} tidak berada di ${P(c.p)}.` : `${S(c.s)} was not in the ${P(c.p)}.`);
    case 'si': return c.yes ? (id ? `${S(c.s)} memegang ${I(c.i)}.` : `${S(c.s)} had the ${I(c.i)}.`) : (id ? `${S(c.s)} tidak pernah menyentuh ${I(c.i)}.` : `${S(c.s)} never touched the ${I(c.i)}.`);
    case 'pi': return c.yes ? (id ? `${I(c.i)} ditemukan di ${P(c.p)}.` : `The ${I(c.i)} was found in the ${P(c.p)}.`) : (id ? `${I(c.i)} tidak ada di ${P(c.p)}.` : `The ${I(c.i)} was not in the ${P(c.p)}.`);
    case 'orSP': return id ? `${S(c.s)} berada di ${P(c.p1)} atau di ${P(c.p2)}.` : `${S(c.s)} was either in the ${P(c.p1)} or the ${P(c.p2)}.`;
    case 'orSI': return id ? `${I(c.i)} dipegang oleh ${S(c.s1)} atau ${S(c.s2)}.` : `Either ${S(c.s1)} or ${S(c.s2)} had the ${I(c.i)}.`;
    case 'orPS': return id ? `Yang ada di ${P(c.p)} adalah ${S(c.s1)} atau ${S(c.s2)}.` : `Whoever was in the ${P(c.p)}, it was ${S(c.s1)} or ${S(c.s2)}.`;
    case 'nor': return id ? `Baik ${S(c.s1)} maupun ${S(c.s2)} tidak memegang ${I(c.i)}.` : `Neither ${S(c.s1)} nor ${S(c.s2)} had the ${I(c.i)}.`;
  }
}

export const culpritOf = (p: Puzzle) => p.item.indexOf(p.weapon);

/** The answer in one sentence per suspect. */
export function solutionLines(p: Puzzle, lang: Lang): string[] {
  return p.suspects.map((s, i) => (lang === 'id' ? `${s}: ${L(lang, p.places[p.place[i]])}, ${L(lang, p.items[p.item[i]])}` : `${s}: ${L(lang, p.places[p.place[i]])}, ${L(lang, p.items[p.item[i]])}`));
}

/** Rewards for clearing a daily case, by difficulty. */
export const DAILY_REWARD: Record<Difficulty, { coins: number; std?: number }> = {
  normal: { coins: 60 },
  hard: { coins: 120 },
  nightmare: { coins: 200, std: 1 },
};
export const MAX_MISTAKES: Record<Difficulty, number> = { normal: 99, hard: 5, nightmare: 3 };
