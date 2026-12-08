import { DEEPCOVER_API } from '../../shared/config';
import type { Answer, Tier } from '../../deepcover/engine';

/* When an answer is not in the game's own list, ask the checker (Claude, behind a small Worker).
 * Verdicts are remembered on this phone too, so asking twice costs nothing. Any failure (offline,
 * no checker set up, a limit reached) just means "not in the files", exactly as before. */

const KEY = 'nightfall.dc.verdicts.v1';
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
type Stored = { valid: boolean; name: string; tier: Tier };

function load(): Record<string, Stored> { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } }
function save(k: string, v: Stored) { try { const all = load(); all[k] = v; localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage full or blocked */ } }

export const remoteEnabled = (api = DEEPCOVER_API) => !!api && typeof fetch === 'function';

/* Ascent is opened with an access code the admin hands out. The code is checked by the Worker (the codes
 * live there as a secret, never in the game), kept on this phone, and sent with each Ascent check. */
const CODE_KEY = 'nightfall.dc.code';
export function accessCode(): string { try { return localStorage.getItem(CODE_KEY) ?? ''; } catch { return ''; } }
export function setAccessCode(code: string) { try { if (code) localStorage.setItem(CODE_KEY, code); else localStorage.removeItem(CODE_KEY); } catch { /* storage blocked */ } }
export type UnlockResult = 'ok' | 'bad' | 'busy' | 'offline';
/** Ask the Worker whether a code opens Ascent. */
export async function tryUnlock(code: string, api = DEEPCOVER_API, doFetch: typeof fetch = fetch): Promise<UnlockResult> {
  if (!api || !code.trim()) return 'offline';
  try {
    const res = await doFetch(`${api.replace(/\/$/, '')}/unlock`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: code.trim() }) });
    if (res.status === 429) return 'busy';
    if (!res.ok) return 'offline';
    return ((await res.json()) as { ok?: boolean }).ok === true ? 'ok' : 'bad';
  } catch {
    return 'offline';
  }
}

/** The checker's answer as a game Answer, or null when it is not accepted (or could not be asked). */
/** Why the last check got no verdict: the checker could not be reached, was busy or out of today's checks,
 *  or failed. null after a real answer (yes or no). A failed check is not a wrong answer. */
export type CheckIssue = 'offline' | 'busy' | 'error' | 'locked' | null;
let lastIssue: CheckIssue = null;
export const checkIssue = () => lastIssue;

export async function checkRemote(promptId: string, question: string, answer: string, api = DEEPCOVER_API, doFetch: typeof fetch = fetch, mode: 'daily' | 'ascent' = 'daily'): Promise<Answer | null> {
  if (!api || norm(answer).length < 2) return null;
  const k = `${promptId}:${norm(answer)}`;
  const toAnswer = (v: Stored): Answer | null => (v.valid ? { name: v.name, alts: [], idx: -1, tier: v.tier, mole: false } : null);
  lastIssue = null;
  const hit = load()[k];
  if (hit) return toAnswer(hit);
  // In a party several phones ask at the same moment: a busy or failed answer is tried once more after a short,
  // random wait (so they do not collide again), all within ~13 s so the room is still waiting for it.
  const started = Date.now();
  let res: Response | null = null;
  for (let attempt = 0; attempt < 2 && !res; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), attempt ? Math.max(3000, 13000 - (Date.now() - started)) : 8000);
    try {
      const r = await doFetch(`${api.replace(/\/$/, '')}/check`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ promptId, question, answer, mode, code: mode === 'ascent' ? accessCode() : undefined }), signal: ctrl.signal });
      if (r.ok || r.status === 403 || r.status === 400 || attempt) res = r;
      else if (r.status === 429 && /daily/i.test(await r.clone().text().catch(() => ''))) res = r; // the day's limit: no point retrying
    } catch {
      if (attempt) { clearTimeout(timer); lastIssue = 'offline'; return null; } // no answer at all: no internet, blocked, or too slow
    } finally {
      clearTimeout(timer);
    }
    if (!res && !attempt) await new Promise((ok) => setTimeout(ok, 500 + Math.random() * 900));
  }
  try {
    if (!res) { lastIssue = 'offline'; return null; }
    // the code was taken back by the admin: forget it, Ascent locks again
    if (res.status === 403) { setAccessCode(''); lastIssue = 'locked'; return null; }
    if (!res.ok) { lastIssue = res.status === 429 || res.status === 503 ? 'busy' : 'error'; return null; }
    const v = (await res.json()) as Partial<Stored>;
    const tier = Number(v.tier);
    const stored: Stored = { valid: v.valid === true, name: typeof v.name === 'string' && v.name ? v.name : answer.toLowerCase(), tier: (tier >= 1 && tier <= 5 ? tier : 3) as Tier };
    // only a "yes" is kept on the phone; the Worker re-judges a "no" after a few days
    if (stored.valid) save(k, stored);
    return toAnswer(stored);
  } catch {
    lastIssue = 'error';
    return null;
  }
}

/* ------------------------------------------------------------------ leaderboards
 * After the Daily the phone sends the seven answers as typed (never a score); the Worker scores them
 * itself and keeps one entry per player per day. Boards are read back for the day or the week. */
export interface BoardRow { rank: number; name: string; depth: number; tiers: string; me?: boolean }
export interface Board { total: number; top: BoardRow[]; me: { rank: number; name: string; depth: number; tiers: string } | null }
export interface Placed { depth: number; tiers: string; rank: number | null; total: number }

/** This player's id on the boards: the cloud account if signed in, else this phone's own id. */
export function boardId(p: { cloudUid?: string; localId: string }): string {
  return (p.cloudUid || p.localId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40).padEnd(6, '0');
}

export async function submitDaily(date: string, pid: string, name: string, picks: (string | null)[], api = DEEPCOVER_API, doFetch: typeof fetch = fetch): Promise<Placed | null> {
  if (!api) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await doFetch(`${api.replace(/\/$/, '')}/lb/submit`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ date, pid, name, picks }), signal: ctrl.signal });
    if (!res.ok) return null;
    return (await res.json()) as Placed;
  } catch { return null; } finally { clearTimeout(timer); }
}

export async function fetchBoard(date: string, pid: string, week = false, api = DEEPCOVER_API, doFetch: typeof fetch = fetch): Promise<Board | null> {
  if (!api) return null;
  try {
    const res = await doFetch(`${api.replace(/\/$/, '')}/lb?date=${date}&pid=${encodeURIComponent(pid)}${week ? '&week=1' : ''}`);
    if (!res.ok) return null;
    return (await res.json()) as Board;
  } catch { return null; }
}

/* ------------------------------------------------------------------ admin
 * The dashboard: the admin key lives only on the admin's phone and in the Worker's secrets. */
const ADMIN_KEY = 'nightfall.admin.key';
export function adminKey(): string { try { return localStorage.getItem(ADMIN_KEY) ?? ''; } catch { return ''; } }
export function setAdminKey(k: string) { try { if (k) localStorage.setItem(ADMIN_KEY, k); else localStorage.removeItem(ADMIN_KEY); } catch { /* blocked */ } }
export interface Judged { q: string; a: string; ok: number; t: number; at: number }
export interface AdminStats { aiToday: number; aiLimit: number; boardToday: number; boardYesterday: number; accepted: Judged[]; rejected: Judged[] }
export async function fetchAdmin(key: string, api = DEEPCOVER_API, doFetch: typeof fetch = fetch): Promise<AdminStats | 'locked' | 'busy' | null> {
  if (!api) return null;
  try {
    const res = await doFetch(`${api.replace(/\/$/, '')}/admin`, { headers: { 'x-admin-key': key } });
    if (res.status === 403) return 'locked';
    if (res.status === 429) return 'busy';
    if (!res.ok) return null;
    return (await res.json()) as AdminStats;
  } catch { return null; }
}
