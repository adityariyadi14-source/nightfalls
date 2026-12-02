/* ============================================================ Deep Cover
 * Seven cases a day, the same for everyone. Each case names a category; you give one answer.
 * Obvious answers barely count; rare ones take you deeper undercover. One answer per case is the Mole. */
import { PROMPTS } from './data';
import type { Prompt } from './data';
import { CASES_PER_DAY, dailyOrder, DEPTH, MOLE_DEPTH, norm, tierOf } from './core';
import type { Answer, Case, Tier } from './core';
export * from './core';

const cache = new Map<string, Case>();
export function caseOf(p: Prompt): Case {
  const hit = cache.get(p.id);
  if (hit) return hit;
  const seen = new Set<string>();
  const raw = p.list.split('|').map((x) => x.trim()).filter(Boolean);
  const entries = raw.filter((x) => { const k = norm(x.replace(/^\*/, '').split('/')[0]); if (seen.has(k)) return false; seen.add(k); return true; });
  const answers = entries.map((x, idx) => {
    const mole = x.startsWith('*');
    const [name, ...alts] = x.replace(/^\*/, '').split('/').map((y) => y.trim());
    return { name, alts, idx, tier: tierOf(idx, entries.length), mole };
  });
  const c = { id: p.id, q: p.q, icon: p.icon, answers };
  cache.set(p.id, c);
  return c;
}
export const ALL_CASES = () => PROMPTS.map(caseOf);


// ------------------------------------------------------------------ the day
/** The seven cases for a date: the same on every phone. Consecutive days avoid repeating yesterday's. */
export function dailyCases(date: string, n = CASES_PER_DAY): Case[] {
  const all = ALL_CASES();
  return dailyOrder(all.length, date, n).map((i) => all[i]);
}
/* ------------------------------------------------------------------ what this player has already seen
 * A case that was just asked comes back only rarely (5% of a fresh case's chance). The chance climbs as
 * other cases go by: 20% after 150 more, and back to a fresh case's chance after about 600 (tuned for ~1000 cases). */
export interface Seen { n: number; at: Record<string, number> }
export const emptySeen = (): Seen => ({ n: 0, at: {} });
/** How likely a case is to be picked, next to a never-seen one (1), given how many cases have passed since. */
export function repeatWeight(gap: number | undefined): number {
  if (gap === undefined) return 1;
  if (gap <= 150) return 0.05 + 0.15 * (Math.max(0, gap) / 150);
  return Math.min(1, 0.2 + 0.8 * ((gap - 150) / 450));
}
/** Record that a case was shown. */
export function markSeen(seen: Seen, id: string): Seen { return { n: seen.n + 1, at: { ...seen.at, [id]: seen.n } }; }
/** All cases in a weighted random order (each drawn by its weight, without repeats). */
function weightedOrder(rand: () => number, seen?: Seen): Case[] {
  return ALL_CASES()
    .map((c) => { const w = seen ? repeatWeight(c.id in seen.at ? seen.n - 1 - seen.at[c.id] : undefined) : 1; return { c, k: Math.pow(rand() || 1e-12, 1 / w) }; })
    .sort((a, b) => b.k - a.k)
    .map((x) => x.c);
}
/** Ascent: n cases, favouring the ones this player has not had lately. */
export function randomCases(rand: () => number = Math.random, n = CASES_PER_DAY, seen?: Seen): Case[] {
  return weightedOrder(rand, seen).slice(0, n);
}

// ------------------------------------------------------------------ ranks
export const RANKS = [
  { min: 0, name: 'Civilian', icon: '🧍' },
  { min: 250, name: 'Informant', icon: '🗣️' },
  { min: 500, name: 'Agent', icon: '🕴️' },
  { min: 800, name: 'Spy', icon: '🕵️' },
  { min: 1150, name: 'Ghost', icon: '👻' }
];
export const rankOf = (depth: number) => [...RANKS].reverse().find((r) => depth >= r.min)!;
/** Each case shares as a moon: the rarer the answer, the fuller the moon. */
export const TIER_SQUARE: Record<Tier, string> = { 1: '🌑', 2: '🌒', 3: '🌓', 4: '🌔', 5: '🌕' };
export const MOLE_MOON = '🌝';
export const MISS_MOON = '☁️';
/** A spoiler-free line to share: one moon per case. */
export function shareText(date: string, picks: (Answer | null)[], depth: number, place = ''): string {
  const sq = picks.map((a) => (!a ? MISS_MOON : a.mole ? MOLE_MOON : TIER_SQUARE[a.tier])).join('');
  return `Luna ${date.slice(8, 10)}/${date.slice(5, 7)} 🦋\n${sq}\n${depth.toLocaleString('id-ID')} m${place ? ` · ${place}` : ''} · Nightfalls`;
}
/** Endless cases for Unlimited: a fresh shuffle each time the list runs out. */
export function endlessCases(count: number, rand: () => number = Math.random, seen?: Seen): Case[] {
  const out: Case[] = [];
  let s = seen ?? emptySeen();
  while (out.length < count) {
    // one pass at a time, and the history moves on with it, so a case from early in the run is unlikely to come straight back
    const pass = weightedOrder(rand, s).slice(0, Math.min(100, count - out.length));
    for (const c of pass) { out.push(c); s = markSeen(s, c.id); }
  }
  return out;
}
/** Coins for finishing today's seven, once. */
export const dailyReward = (depth: number) => Math.min(120, 30 + Math.floor(depth / 60));
