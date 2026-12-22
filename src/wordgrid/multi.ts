import { DEFAULT_ROUND, MIN_LEN, ROUNDS, SIZE, drawBoard, isPath, wordOf, wordScore } from './engine';
import { SEEDS } from './seeds';
import { WORDS } from './words';

/* Night Cipher in a room: everyone gets the same board at the same moment and races the same clock. Each player
 * finds words on their own (two players can both score the same word); scores show live, so the table always knows
 * who leads. When the clock runs out, everyone's words open and the highest score wins. */

/** classic: just the race. jumpscare: a wrong word scares you and freezes you for a few seconds. */
export type NcMode = 'classic' | 'jumpscare';
export const NC_MODES: NcMode[] = ['classic', 'jumpscare'];
export type NcSettings = { seconds: number; mode?: NcMode };
/** how long a wrong word freezes a player in jumpscare mode */
/** a miss in jumpscare mode: about a second of the face, then three seconds of red ice */
export const NC_FREEZE_MS = 4200;
export const NC_MIN_PLAYERS = 2;
export const NC_MAX_PLAYERS = 8;
/** the countdown before the board turns over */
export const NC_COUNT_MS = 3000;
export const defaultNcSettings = (): NcSettings => ({ seconds: DEFAULT_ROUND, mode: 'classic' });
export function sanitizeNcSettings(cur: NcSettings, patch: Partial<NcSettings>): NcSettings {
  const seconds = ROUNDS.includes(Number(patch.seconds) as 60) ? Number(patch.seconds) : cur.seconds;
  const mode = NC_MODES.includes(patch.mode as NcMode) ? (patch.mode as NcMode) : cur.mode ?? 'classic';
  return { seconds, mode };
}
export const validateNc = (n: number): string | null =>
  n < NC_MIN_PLAYERS ? `Night Cipher needs at least ${NC_MIN_PLAYERS} players.` : n > NC_MAX_PLAYERS ? `Night Cipher fits at most ${NC_MAX_PLAYERS} players.` : null;

type Seat = { id: string; name: string; avatar: number; photo?: string; frame?: string; isHost: boolean; connected: boolean };
export type NcPlayer = Seat & { found: string[]; score: number; /** when their score last went up, for ties */ last: number; /** jumpscare mode: frozen until then */ frozenUntil?: number; scares?: number };
export type NcPhase = 'count' | 'play' | 'gameOver';
export type NcState = { seed: number; board: string[]; settings: NcSettings; phase: NcPhase; startsAt: number; endsAt: number; players: NcPlayer[] };
/** `miss`: a wrong word (checked on the player's device), which freezes them in jumpscare mode */
export type NcAction = { a: 'word'; path: number[] } | { a: 'miss' };

let book: Set<string> | null = null;
const codebook = () => (book ??= new Set(WORDS.split('\n')));

/** `recent`: the seeds this room has played; none of them comes back until the list runs dry */
export function createNcGame(seats: Seat[], settings: NcSettings, now: number, recent: number[] = [], rand: () => number = Math.random): NcState {
  const fresh = SEEDS.filter((s) => !recent.includes(s));
  const pool = fresh.length ? fresh : SEEDS;
  const seed = pool[Math.floor(rand() * pool.length)];
  const startsAt = now + NC_COUNT_MS;
  return {
    seed, board: drawBoard(seed), settings: { ...settings }, phase: 'count', startsAt, endsAt: startsAt + settings.seconds * 1000,
    players: seats.map((s) => ({ ...s, found: [], score: 0, last: 0 }))
  };
}

export function ncAct(g: NcState, id: string, action: NcAction, now: number): string | null {
  const p = g.players.find((x) => x.id === id);
  if (!p) return 'You are not in this round.';
  if (action?.a !== 'word' && action?.a !== 'miss') return 'Unknown action.';
  ncTick(g, now);
  if (g.phase !== 'play') return g.phase === 'count' ? 'The board is not open yet.' : 'Time is up.';
  if (action.a === 'miss') {
    // only jumpscare mode punishes a miss, and a frozen player isn't frozen again
    if (g.settings.mode !== 'jumpscare' || (p.frozenUntil ?? 0) > now) return null;
    p.frozenUntil = now + NC_FREEZE_MS;
    p.scares = (p.scares ?? 0) + 1;
    return null;
  }
  if ((p.frozenUntil ?? 0) > now) return 'Frozen.';
  const path = Array.isArray(action.path) ? action.path.slice(0, SIZE * SIZE).map(Number) : [];
  if (!path.every((n) => Number.isInteger(n)) || !isPath(path)) return 'Those letters are not joined.';
  const word = wordOf(g.board, path);
  if (word.length < MIN_LEN) return 'At least 3 letters.';
  if (p.found.includes(word)) return null; // already counted: a double send, not an error
  if (!codebook().has(word)) return 'Not in the codebook.';
  p.found.push(word);
  p.score += wordScore(word.length);
  p.last = now;
  return null;
}

export function ncTick(g: NcState, now: number): boolean {
  if (g.phase === 'count' && now >= g.startsAt) { g.phase = 'play'; return true; }
  if (g.phase === 'play' && now >= g.endsAt) { g.phase = 'gameOver'; return true; }
  return false;
}
export function ncRemovePlayer(g: NcState, id: string) {
  g.players = g.players.filter((p) => p.id !== id);
  if (!g.players.length) g.phase = 'gameOver';
}
export function ncSetConnected(g: NcState, id: string, on: boolean) {
  const p = g.players.find((x) => x.id === id);
  if (p) p.connected = on;
  if (!g.players.some((x) => x.connected)) g.phase = 'gameOver';
}

export type NcPlayerView = {
  id: string; name: string; avatar: number; photo?: string; frame?: string; isHost: boolean; connected: boolean;
  score: number; words: number; rank: number;
  /** jumpscare mode: frozen until then (server time), and how many times they were scared */
  frozenUntil?: number; scares?: number;
  /** the player's own words while playing; everyone's once time is up */
  found: string[] | null;
};
export type NcView = { phase: NcPhase; startsAt: number; endsAt: number; seconds: number; mode: NcMode; board: string[]; players: NcPlayerView[] };

/** highest score first; on a tie, whoever got there first */
export const ncOrder = (players: NcPlayer[]) => [...players].sort((a, b) => b.score - a.score || (a.last || Infinity) - (b.last || Infinity) || a.name.localeCompare(b.name));

export function buildNcView(g: NcState, forId: string): NcView {
  const over = g.phase === 'gameOver';
  return {
    phase: g.phase, startsAt: g.startsAt, endsAt: g.endsAt, seconds: g.settings.seconds, mode: g.settings.mode ?? 'classic',
    // the board stays face down through the countdown
    board: g.phase === 'count' ? g.board.map(() => '') : g.board,
    players: ncOrder(g.players).map((p, i) => ({
      id: p.id, name: p.name, avatar: p.avatar, photo: p.photo, frame: p.frame, isHost: p.isHost, connected: p.connected,
      score: p.score, words: p.found.length, rank: i + 1, frozenUntil: p.frozenUntil, scares: p.scares,
      found: over || p.id === forId ? p.found : null
    }))
  };
}
