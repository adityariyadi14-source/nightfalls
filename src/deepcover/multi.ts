/* ============================================================ Deep Cover · together
 * Up to six players share a sky. Every round shows the same case to everyone; each player answers on
 * their own phone (six tries, one clock). Answers stay hidden until everyone is done or the clock runs
 * out, then all the Lunas fly up together, each by her own answer. Highest after the last round wins. */
import { ALL_CASES, caseOf, DEPTH, depthOf, match, norm, randomCases, TRIES } from './engine';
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

/** Special modes. twins: an answer someone else also gave flies nobody. letter: every case comes with a first
 *  letter the answer must start with, and a hit flies a quarter higher. one: one try a case, a hit flies half again higher. */
export type DcMode = 'classic' | 'twins' | 'letter' | 'one';
export const DC_MODES: DcMode[] = ['classic', 'twins', 'letter', 'one'];
export const DC_LETTER_BONUS = 1.25;
export const DC_ONE_BONUS = 1.5;
export interface DcSettings { rounds: (typeof DC_ROUNDS)[number]; seconds: (typeof DC_SECONDS)[number]; mode?: DcMode }
export const defaultDcSettings = (): DcSettings => ({ rounds: 7, seconds: 45, mode: 'classic' });
export const dcModeOf = (s: DcSettings): DcMode => s.mode ?? 'classic';
/** how many tries a case gives in this mode */
export const dcTries = (s: DcSettings) => (dcModeOf(s) === 'one' ? 1 : TRIES);
export function sanitizeDcSettings(base: DcSettings, patch: Partial<DcSettings>): DcSettings {
  const out = { ...base };
  if (patch && (DC_ROUNDS as readonly number[]).includes(Number(patch.rounds))) out.rounds = Number(patch.rounds) as DcSettings['rounds'];
  if (patch && (DC_SECONDS as readonly number[]).includes(Number(patch.seconds))) out.seconds = Number(patch.seconds) as DcSettings['seconds'];
  if (patch && patch.mode !== undefined) out.mode = DC_MODES.includes(patch.mode) ? patch.mode : 'classic';
  if (!out.mode) out.mode = 'classic';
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
export interface DcEntry { tries: number; done: boolean; pick: string | null; tier: number; depth: number; checking?: boolean; ai?: boolean; twin?: boolean }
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
  /** Locked Letter: the first letter for each case */
  letters?: string[];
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
  if (dcModeOf(settings) === 'letter') g.letters = ids.map((id) => letterFor(caseById(id), rand));
  for (const p of g.players) g.totals[p.id] = 0;
  g.entries.push(Object.fromEntries(g.players.map((p) => [p.id, blank()])));
  return g;
}

const active = (g: DcState) => g.players.filter((p) => p.connected);
const allDone = (g: DcState) => { const a = active(g); return a.length > 0 && a.every((p) => g.entries[g.round][p.id]?.done); };

/** a first letter that at least two of the case's answers start with (one will do for a small case) */
export function letterFor(c: Case | undefined, rand: () => number = Math.random): string {
  if (!c) return 'a';
  const count = new Map<string, number>();
  for (const a of c.answers) { if (a.mole) continue; const l = norm(a.name)[0]; if (l && /[a-z]/.test(l)) count.set(l, (count.get(l) ?? 0) + 1); }
  const good = [...count].filter(([, n]) => n >= 2).map(([l]) => l);
  const pool = good.length ? good : [...count.keys()];
  return pool.length ? pool[Math.floor(rand() * pool.length)] : 'a';
}

/** Close the round: everyone not done misses, heights are added and the shared flight begins. */
function land(g: DcState, now: number) {
  const row = g.entries[g.round];
  if (dcModeOf(g.settings) === 'twins') {
    // No Twins: an answer two or more players gave flies none of them
    const seen = new Map<string, string[]>();
    for (const p of g.players) { const e = row[p.id]; if (e?.done && e.pick && e.depth > 0) { const k = norm(e.pick); seen.set(k, [...(seen.get(k) ?? []), p.id]); } }
    for (const ids of seen.values()) if (ids.length > 1) for (const id of ids) { row[id].twin = true; row[id].depth = 0; }
  }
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
  const mode = dcModeOf(g.settings);
  const letter = g.letters?.[g.round];
  if (mode === 'letter' && letter && norm(guess)[0] !== letter) return `The answer must start with ${letter.toUpperCase()}.`;
  // two players can land the same answer: it is a matter of who knows, not who is fastest
  const a = match(c, guess);
  const aiTier = Math.round(Number(ai?.tier));
  e.checking = false;
  if (a) { e.done = true; e.pick = a.name; e.tier = a.mole ? 6 : a.tier; e.depth = depthOf(a); }
  else if (ai && aiTier >= 1 && aiTier <= 5) { e.done = true; e.ai = true; e.pick = String(ai.name || guess).slice(0, 40); e.tier = aiTier; e.depth = DEPTH[aiTier as 1]; }
  else { e.tries += 1; if (e.tries >= dcTries(g.settings)) e.done = true; }
  if (e.done && e.depth > 0) e.depth = Math.round(e.depth * (mode === 'letter' ? DC_LETTER_BONUS : mode === 'one' ? DC_ONE_BONUS : 1));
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
  entry: { tries: number; done: boolean; pick: string | null; tier: number; depth: number; checking?: boolean; ai?: boolean; twin?: boolean };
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
  mode: DcMode;
  /** Locked Letter: the letter for this case */
  letter: string | null;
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
    mode: dcModeOf(g.settings),
    letter: g.letters?.[g.round] ?? null,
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
