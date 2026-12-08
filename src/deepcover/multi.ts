/* ============================================================ Deep Cover · together
 * Up to six players share a sky. Every round shows the same case to everyone; each player answers on
 * their own phone (six tries, one clock). Answers stay hidden until everyone is done or the clock runs
 * out, then all the Lunas fly up together, each by her own answer. Highest after the last round wins. */
import { ALL_CASES, caseOf, DEPTH, depthOf, match, randomCases, TRIES } from './engine';
import type { Case } from './engine';
import { PROMPTS } from './data';

export const DC_MAX_PLAYERS = 6;
export const DC_MIN_PLAYERS = 2;
export const DC_ROUNDS = [5, 7, 10] as const;
export const DC_SECONDS = [30, 45, 60] as const;
/** how long the shared flight lasts before the next case */
export const DC_FLY_MS = 6500;
/** how long the clock may run over while someone's answer is still with the AI checker */
export const DC_CHECK_GRACE_MS = 16000; // the phone gives the checker up to ~13 s, with one retry

export interface DcSettings { rounds: (typeof DC_ROUNDS)[number]; seconds: (typeof DC_SECONDS)[number] }
export const defaultDcSettings = (): DcSettings => ({ rounds: 7, seconds: 45 });
export function sanitizeDcSettings(base: DcSettings, patch: Partial<DcSettings>): DcSettings {
  const out = { ...base };
  if (patch && (DC_ROUNDS as readonly number[]).includes(Number(patch.rounds))) out.rounds = Number(patch.rounds) as DcSettings['rounds'];
  if (patch && (DC_SECONDS as readonly number[]).includes(Number(patch.seconds))) out.seconds = Number(patch.seconds) as DcSettings['seconds'];
  return out;
}
export function validateDc(n: number): string | null {
  if (n < DC_MIN_PLAYERS) return `Need at least ${DC_MIN_PLAYERS} players.`;
  if (n > DC_MAX_PLAYERS) return `Deep Cover fits at most ${DC_MAX_PLAYERS} players.`;
  return null;
}

export interface DcPlayer { id: string; name: string; avatar: number; photo?: string; frame?: string; isHost: boolean; connected: boolean; skin?: string; emote?: { e: string; at: number } }
/** the reactions players can send */
export const DC_EMOTES = ['👏', '😱', '🔥', '😂', '🤯', '🫡'] as const;
/** One player's go at one case. tier: 0 miss, 1-5, 6 the secret answer. */
export interface DcEntry { tries: number; done: boolean; pick: string | null; tier: number; depth: number; checking?: boolean; ai?: boolean }
export type DcPhase = 'answer' | 'fly' | 'gameOver';
export interface DcState {
  settings: DcSettings;
  players: DcPlayer[];
  caseIds: string[];
  round: number;
  phase: DcPhase;
  /** answer clock end, or the end of the flight */
  until: number;
  entries: Record<string, DcEntry>[];
  /** heights before the current round's flight is added */
  totals: Record<string, number>;
}

const blank = (): DcEntry => ({ tries: 0, done: false, pick: null, tier: 0, depth: 0 });
const byId = new Map<string, Case>();
function caseById(id: string): Case | undefined {
  if (!byId.size) for (const c of ALL_CASES()) byId.set(c.id, c);
  return byId.get(id) ?? (PROMPTS.find((p) => p.id === id) ? caseOf(PROMPTS.find((p) => p.id === id)!) : undefined);
}

export function createDcGame(players: DcPlayer[], settings: DcSettings, now: number, rand: () => number = Math.random): DcState {
  const ids = randomCases(rand, settings.rounds).map((c) => c.id);
  const g: DcState = { settings, players: players.map((p) => ({ ...p })), caseIds: ids, round: 0, phase: 'answer', until: now + settings.seconds * 1000, entries: [], totals: {} };
  for (const p of g.players) g.totals[p.id] = 0;
  g.entries.push(Object.fromEntries(g.players.map((p) => [p.id, blank()])));
  return g;
}

const active = (g: DcState) => g.players.filter((p) => p.connected);
const allDone = (g: DcState) => { const a = active(g); return a.length > 0 && a.every((p) => g.entries[g.round][p.id]?.done); };

/** Close the round: everyone not done misses, heights are added and the shared flight begins. */
function land(g: DcState, now: number) {
  const row = g.entries[g.round];
  for (const p of g.players) { const e = row[p.id] ?? (row[p.id] = blank()); if (!e.done) e.done = true; g.totals[p.id] = (g.totals[p.id] ?? 0) + e.depth; }
  g.phase = 'fly';
  g.until = now + DC_FLY_MS;
}

/** A player's phone is asking the AI checker about an answer that is not in the files. */
export function dcChecking(g: DcState, id: string, off = false): string | null {
  if (g.phase !== 'answer') return 'Not answering now.';
  const e = g.entries[g.round][id];
  if (!e || e.done) return 'Not answering.';
  e.checking = !off; // off: the checker gave no verdict, the player answers again
  return null;
}

/** `ai`: the checker's verdict for an answer the files do not have (never the secret answer). */
export function dcGuess(g: DcState, id: string, text: string, now: number, ai?: { name: string; tier: number } | null): string | null {
  if (g.phase !== 'answer') return 'Not answering now.';
  const e = g.entries[g.round][id];
  if (!e) return 'Not in this game.';
  if (e.done) return 'Already answered.';
  const c = caseById(g.caseIds[g.round]);
  if (!c) return 'Unknown case.';
  const guess = String(text ?? '').slice(0, 40).trim();
  if (!guess) return 'Type an answer.';
  // two players can land the same answer: it is a matter of who knows, not who is fastest
  const a = match(c, guess);
  const aiTier = Math.round(Number(ai?.tier));
  e.checking = false;
  if (a) { e.done = true; e.pick = a.name; e.tier = a.mole ? 6 : a.tier; e.depth = depthOf(a); }
  else if (ai && aiTier >= 1 && aiTier <= 5) { e.done = true; e.ai = true; e.pick = String(ai.name || guess).slice(0, 40); e.tier = aiTier; e.depth = DEPTH[aiTier as 1]; }
  else { e.tries += 1; if (e.tries >= TRIES) e.done = true; }
  if (allDone(g)) land(g, now);
  return null;
}

export function dcSkin(g: DcState, id: string, skin: string): string | null {
  const p = g.players.find((x) => x.id === id);
  if (!p) return 'Not in this game.';
  p.skin = String(skin ?? '').slice(0, 40) || undefined;
  return null;
}

/** A quick reaction above your Luna (at most one every second and a half). */
export function dcEmote(g: DcState, id: string, e: string, now: number): string | null {
  const p = g.players.find((x) => x.id === id);
  if (!p) return 'Not in this game.';
  if (!(DC_EMOTES as readonly string[]).includes(e)) return 'Unknown reaction.';
  if (p.emote && now - p.emote.at < 1500) return 'Too fast.';
  p.emote = { e, at: now };
  return null;
}

/** Host can cut a flight short. */
export function dcNext(g: DcState, id: string, now: number): string | null {
  if (!g.players.find((p) => p.id === id)?.isHost) return 'Only the host can do that.';
  if (g.phase !== 'fly') return 'Nothing to skip.';
  g.until = now;
  dcTick(g, now);
  return null;
}

export function dcTick(g: DcState, now: number): boolean {
  if (g.phase === 'answer') {
    const checking = active(g).some((p) => g.entries[g.round][p.id]?.checking);
    if (allDone(g) || (now >= g.until && (!checking || now >= g.until + DC_CHECK_GRACE_MS))) { land(g, now); return true; }
  }
  if (g.phase === 'fly' && now >= g.until) {
    if (g.round + 1 >= g.caseIds.length) { g.phase = 'gameOver'; g.until = now; return true; }
    g.round += 1;
    g.entries.push(Object.fromEntries(g.players.map((p) => [p.id, blank()])));
    g.phase = 'answer';
    g.until = now + g.settings.seconds * 1000;
    return true;
  }
  return false;
}

export function dcRemovePlayer(g: DcState, id: string, now: number) {
  const p = g.players.find((x) => x.id === id);
  if (p) p.connected = false;
  if (!g.players.some((x) => x.connected)) { g.phase = 'gameOver'; return; }
  if (g.phase === 'answer' && allDone(g)) land(g, now);
}

export interface DcPlayerView extends DcPlayer {
  total: number;
  /** this round: hidden for others until the flight */
  entry: { tries: number; done: boolean; pick: string | null; tier: number; depth: number; checking?: boolean; ai?: boolean };
  /** one moon per finished round: tier 0-6 */
  tiers: number[];
}
export interface DcView {
  settings: DcSettings;
  phase: DcPhase;
  round: number;
  rounds: number;
  until: number;
  case: { id: string; q: string; icon: string } | null;
  players: DcPlayerView[];
  /** all cases with every player's pick, once the game is over */
  recap: { q: string; picks: Record<string, { pick: string | null; tier: number; depth: number }> }[] | null;
}

export function buildDcView(g: DcState, forId: string): DcView {
  const c = caseById(g.caseIds[g.round]);
  const shown = g.phase !== 'answer';
  const finished = (k: number) => k < g.round || (k === g.round && shown);
  return {
    settings: g.settings,
    phase: g.phase,
    round: g.round,
    rounds: g.caseIds.length,
    until: g.until,
    case: c ? { id: c.id, q: c.q, icon: c.icon } : null,
    players: g.players.map((p) => {
      const e = g.entries[g.round]?.[p.id] ?? blank();
      const open = shown || p.id === forId;
      return {
        ...p,
        // heights grow only when a round lands, so nobody's progress gives their answer away
        total: g.totals[p.id] ?? 0,
        entry: open ? { ...e } : { tries: e.tries, done: e.done, pick: null, tier: 0, depth: 0, checking: e.checking },
        tiers: g.entries.filter((_, k) => finished(k)).map((row) => row[p.id]?.tier ?? 0)
      };
    }),
    recap: g.phase === 'gameOver' ? g.caseIds.map((id, k) => ({ q: caseById(id)?.q ?? id, picks: Object.fromEntries(g.players.map((p) => { const e = g.entries[k]?.[p.id] ?? blank(); return [p.id, { pick: e.pick, tier: e.tier, depth: e.depth }]; })) })) : null
  };
}
