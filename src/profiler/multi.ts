import { CLUES, caseAt, check, fitsAll, known, nextCase, norm, suspects, type Clue, type Lang } from './engine';
import type { Cat } from './words';

/* Profiler in a room: everyone works the same case at once. Each player names suspects in private; the next clue
 * opens for all when every player's suspect fits every clue so far, or when the clock runs out. At the end the files
 * open: everyone's chain of suspects shows, and the fewest suspects with a fitting last one wins. */

export type PfSettings = { seconds: number; lang: Lang };
export const PF_SECONDS = [45, 60, 90] as const;
export const PF_MIN_PLAYERS = 2;
export const PF_MAX_PLAYERS = 8;
export const defaultPfSettings = (): PfSettings => ({ seconds: 60, lang: 'id' });
export function sanitizePfSettings(cur: PfSettings, patch: Partial<PfSettings>): PfSettings {
  const seconds = PF_SECONDS.includes(Number(patch.seconds) as 45) ? Number(patch.seconds) : cur.seconds;
  // the cases are Indonesian, so the answers are too
  return { seconds, lang: 'id' };
}
export const validatePf = (n: number): string | null => n < PF_MIN_PLAYERS ? `Profiler needs at least ${PF_MIN_PLAYERS} players.` : n > PF_MAX_PLAYERS ? `Profiler fits at most ${PF_MAX_PLAYERS} players.` : null;

type Seat = { id: string; name: string; avatar: number; photo?: string; frame?: string; isHost: boolean; connected: boolean };
export type PfPlayer = Seat & { chain: string[]; tries: number; kept: number; miss: { word: string; broke: number } | null };
export type PfState = { caseIdx: number; settings: PfSettings; step: number; phase: 'clue' | 'gameOver'; endsAt: number; players: PfPlayer[] };

/** `recent`: the cases this room has played, oldest first; none of the last 135 comes back */
export function createPfGame(seats: Seat[], settings: PfSettings, now: number, recent: number[] = []): PfState {
  return { caseIdx: nextCase(recent), settings: { ...settings }, step: 0, phase: 'clue', endsAt: now + settings.seconds * 1000, players: seats.map((s) => ({ ...s, chain: [], tries: 0, kept: 0, miss: null })) };
}
const caseOf = (g: PfState) => caseAt(g.caseIdx);
const fitsNow = (g: PfState, p: PfPlayer) => { const w = p.chain[p.chain.length - 1]; return !!w && fitsAll(check(w, caseOf(g), g.step)); };

/** how long a new clue stays up when every suspect already fits it, so it can be read before the card moves on */
export const PF_AUTO_MS = 2500;
const allFit = (g: PfState) => { const here = g.players.filter((p) => p.connected); return here.length > 0 && here.every((p) => fitsNow(g, p)); };
function advance(g: PfState, now: number) {
  for (const p of g.players) if (fitsNow(g, p)) p.kept++;
  for (const p of g.players) p.miss = null;
  if (g.step >= CLUES - 1) { g.phase = 'gameOver'; return; }
  g.step++;
  // if everyone's suspect still fits the new clue, nobody has to type it again: the card moves on by itself shortly
  g.endsAt = now + (allFit(g) ? PF_AUTO_MS : g.settings.seconds * 1000);
}
/** the next clue opens as soon as every player still here has a suspect that fits every clue so far */
function maybeAdvance(g: PfState, now: number) {
  if (allFit(g)) advance(g, now);
}

export function pfName(g: PfState, id: string, text: string, now: number): string | null {
  if (g.phase !== 'clue') return 'The case is closed.';
  const p = g.players.find((x) => x.id === id);
  if (!p) return 'You are not in this case.';
  const w = norm(text).slice(0, 24);
  if (!w) return null;
  if (!known(w, g.settings.lang).length) return 'Not in our files. Try another word.';
  p.tries++;
  const r = check(w, caseOf(g), g.step)!;
  if (fitsAll(r)) { if (p.chain[p.chain.length - 1] !== w) p.chain.push(w); p.miss = null; maybeAdvance(g, now); }
  else p.miss = { word: w, broke: r.findIndex((x) => !x) + 1 };
  return null;
}
export function pfTick(g: PfState, now: number): boolean {
  if (g.phase !== 'clue' || now < g.endsAt) return false;
  advance(g, now);
  return true;
}
export function pfRemovePlayer(g: PfState, id: string, now: number) {
  g.players = g.players.filter((p) => p.id !== id);
  if (!g.players.length) { g.phase = 'gameOver'; return; }
  if (g.phase === 'clue') maybeAdvance(g, now);
}
export function pfSetConnected(g: PfState, id: string, on: boolean, now: number) {
  const p = g.players.find((x) => x.id === id);
  if (p) p.connected = on;
  if (!on && g.phase === 'clue') maybeAdvance(g, now);
}

export type PfPlayerView = { id: string; name: string; avatar: number; photo?: string; frame?: string; isHost: boolean; connected: boolean; suspects: number; tries: number; kept: number; fits: boolean; chain: string[] | null; miss: { word: string; broke: number } | null; rank?: number };
export type PfView = { step: number; phase: 'clue' | 'gameOver'; endsAt: number; seconds: number; lang: Lang; cat: Cat; clues: Clue[]; players: PfPlayerView[]; answers: string[] | null };

/** the end: a suspect that fits all five first, then the clues kept, then the fewest suspects, then the fewest tries */
const order = (g: PfState) => [...g.players].sort((a, b) => Number(fitsNow(g, b)) - Number(fitsNow(g, a)) || b.kept - a.kept || a.chain.length - b.chain.length || a.tries - b.tries);

export function buildPfView(g: PfState, forId: string): PfView {
  const cs = caseOf(g);
  const over = g.phase === 'gameOver';
  const ranked = over ? order(g) : g.players;
  return {
    step: g.step, phase: g.phase, endsAt: g.endsAt, seconds: g.settings.seconds, lang: g.settings.lang, cat: cs.cat,
    clues: cs.clues.slice(0, over ? CLUES : g.step + 1),
    players: ranked.map((p, i) => ({
      id: p.id, name: p.name, avatar: p.avatar, photo: p.photo, frame: p.frame, isHost: p.isHost, connected: p.connected,
      suspects: p.chain.length, tries: p.tries, kept: p.kept, fits: fitsNow(g, p),
      // nobody sees another player's words until the case is closed
      chain: over || p.id === forId ? p.chain : null,
      miss: p.id === forId ? p.miss : null,
      rank: over ? i + 1 : undefined
    })),
    answers: over ? suspects(cs) : null
  };
}
