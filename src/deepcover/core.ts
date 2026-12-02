/* Deep Cover: the parts that need no data (types, depths, answer matching, the day's seeded order),
 * so the Cloudflare Worker can use them without loading all thousand cases at start-up. */

export interface Answer { name: string; alts: string[]; idx: number; tier: Tier; mole: boolean }
export type Tier = 1 | 2 | 3 | 4 | 5;
export interface Case { id: string; q: string; icon: string; answers: Answer[] }

/** How deep each tier takes you, in metres. The Mole is the deepest of all. */
export const DEPTH: Record<Tier, number> = { 1: 10, 2: 50, 3: 150, 4: 600, 5: 850 };
export const MOLE_DEPTH = 1500;
export const TIER_NAME: Record<Tier, string> = { 1: 'Too obvious', 2: 'Common', 3: 'Sharp', 4: 'Rare', 5: 'Deep cut' };
export const CASES_PER_DAY = 7;
export const TRIES = 6;

/** Lower-case, no accents, no punctuation or spaces: "Lumba-lumba" → "lumbalumba". */
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
/** Words people often put in front ("ikan hiu", "tari saman") that the list may or may not carry. */
export const PREFIXES = ['ikan', 'tari', 'gunung', 'pulau', 'kota', 'burung', 'bunga', 'kue', 'suku', 'provinsi', 'buah', 'negara', 'kabupaten', 'mata uang', 'unsur', 'planet', 'bintang', 'kumbang', 'kupu kupu'];
export function variants(s: string): string[] {
  const low = s.toLowerCase().trim().replace(/-/g, ' ');
  const out = new Set([norm(low)]);
  for (const p of PREFIXES) if (low.startsWith(p + ' ')) out.add(norm(low.slice(p.length + 1)));
  return [...out].filter(Boolean);
}

export function tierOf(idx: number, n: number): Tier {
  const f = n <= 1 ? 0 : idx / (n - 1);
  // only the very first answers anyone would give stay at 10 m; fairly known and rare ones climb sooner
  return f < 0.06 ? 1 : f < 0.2 ? 2 : f < 0.42 ? 3 : f < 0.7 ? 4 : 5;
}

export function lev(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, cur[j]); }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Which answer (if any) a guess means: exact first (names, aliases, with or without a prefix), then a small typo. */
export function match(c: Case, guess: string): Answer | null {
  const gs = variants(guess);
  if (!gs.length || gs[0].length < 2) return null;
  for (const a of c.answers) for (const n of [a.name, ...a.alts]) { const vs = variants(n); if (gs.some((g) => vs.includes(g))) return a; }
  let best: Answer | null = null, bestD = 9, tie = false;
  for (const a of c.answers) for (const n of [a.name, ...a.alts]) for (const v of variants(n)) for (const g of gs) {
    const max = g.length >= 9 ? 2 : g.length >= 5 ? 1 : 0;
    if (!max) continue;
    const d = lev(g, v, max);
    if (d > max) continue;
    if (d < bestD) { best = a; bestD = d; tie = false; } else if (d === bestD && best !== a) tie = true;
  }
  return tie ? null : best;
}
export const depthOf = (a: Answer) => (a.mole ? MOLE_DEPTH : DEPTH[a.tier]);

export function seedOf(text: string) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rngOf(seed: number) { let a = seed || 1; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Which positions in the full case list make up a date's Daily (the same on every phone and in the Worker). */
export function dailyOrder(count: number, date: string, n = CASES_PER_DAY): number[] {
  const r = rngOf(seedOf('deepcover:' + date));
  return Array.from({ length: count }, (_, i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).slice(0, n).map((x) => x.i);
}
