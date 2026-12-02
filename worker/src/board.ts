/* Deep Cover leaderboards: the pure parts, shared by the Worker and its tests.
 * A player sends the seven answers they gave in the Daily, never a score. The Worker works the height
 * out itself from the game's own lists (and the stored AI verdicts), so a score cannot be made up. */
import { dailyOrder, DEPTH, depthOf, match, MOLE_DEPTH, norm } from '../../src/deepcover/core';
import type { Case, Tier } from '../../src/deepcover/core';
import { CASES } from './cases.gen';

/** A date's seven cases, parsed only when asked for. */
export function dayCases(date: string): Case[] {
  return dailyOrder(CASES.length, date).map((i) => {
    const raw = JSON.parse(CASES[i]) as { id: string; a: [string, string[], number, number][] };
    return { id: raw.id, q: '', icon: '', answers: raw.a.map(([name, alts, tier, mole], idx) => ({ name, alts, idx, tier: tier as Tier, mole: !!mole })) };
  });
}

export interface Entry { name: string; depth: number; tiers: string }
export interface Submit { date: string; pid: string; name: string; picks: (string | null)[] }

/** A submission the Worker will look at: today's date (give or take a day for time zones), a player id, a short name and seven answers. */
export function readSubmit(body: unknown, now = new Date()): Submit | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const date = typeof b.date === 'string' ? b.date : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const at = Date.parse(date + 'T12:00:00Z');
  if (!Number.isFinite(at) || Math.abs(at - now.getTime()) > 40 * 3600 * 1000) return null;
  const pid = typeof b.pid === 'string' ? b.pid : '';
  if (!/^[a-zA-Z0-9_-]{6,40}$/.test(pid)) return null;
  const name = cleanName(b.name);
  if (!name) return null;
  if (!Array.isArray(b.picks) || b.picks.length !== 7) return null;
  const picks = b.picks.map((x) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, 60) : null));
  return { date, pid, name, picks };
}

/** Names: printable, single spaces, at most 20 characters. */
export function cleanName(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
}

/** The height a day's answers are worth, case by case: the game's lists first, then a stored AI verdict. */
export async function scoreDay(date: string, picks: (string | null)[], verdict: (promptId: string, answer: string) => Promise<{ valid: boolean; tier: number } | null>): Promise<{ depth: number; tiers: number[] }> {
  const cases = dayCases(date);
  const tiers: number[] = [];
  let depth = 0;
  for (let i = 0; i < cases.length; i++) {
    const p = picks[i];
    if (!p) { tiers.push(0); continue; }
    const a = match(cases[i], p);
    if (a) { depth += depthOf(a); tiers.push(a.mole ? 6 : a.tier); continue; }
    const v = await verdict(cases[i].id, p);
    if (v?.valid && v.tier >= 1 && v.tier <= 5) { depth += DEPTH[v.tier as 1]; tiers.push(v.tier); } else tiers.push(0);
  }
  return { depth: Math.min(depth, 7 * MOLE_DEPTH), tiers };
}

/** Rank a board: deepest first, ties by fewer misses, then by name. */
export function rankBoard(rows: (Entry & { pid: string })[], me?: string, top = 50) {
  const sorted = [...rows].sort((a, b) => b.depth - a.depth || (a.tiers.split('').filter((x) => x === '0').length - b.tiers.split('').filter((x) => x === '0').length) || a.name.localeCompare(b.name));
  const mine = me ? sorted.findIndex((r) => r.pid === me) : -1;
  return {
    total: sorted.length,
    top: sorted.slice(0, top).map((r, k) => ({ rank: k + 1, name: r.name, depth: r.depth, tiers: r.tiers, me: r.pid === me })),
    me: mine >= 0 ? { rank: mine + 1, name: sorted[mine].name, depth: sorted[mine].depth, tiers: sorted[mine].tiers } : null
  };
}

/** A week: each player's days added up (a missed day counts as nothing). */
export function sumWeek(days: (Entry & { pid: string })[][]): (Entry & { pid: string; days: number })[] {
  const by = new Map<string, Entry & { pid: string; days: number }>();
  for (const day of days) for (const r of day) {
    const cur = by.get(r.pid) ?? { pid: r.pid, name: r.name, depth: 0, tiers: '', days: 0 };
    cur.depth += r.depth; cur.days += 1; cur.name = r.name; cur.tiers = String(cur.days);
    by.set(r.pid, cur);
  }
  return [...by.values()];
}

/** The seven days ending on `date`, newest first. */
export function weekOf(date: string): string[] {
  const t = Date.parse(date + 'T12:00:00Z');
  return Array.from({ length: 7 }, (_, k) => new Date(t - k * 86400000).toISOString().slice(0, 10));
}
export const boardKey = (date: string, pid: string) => `lb:${date}:${pid}`;
export { norm };
