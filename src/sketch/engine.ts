/**
 * Sketch Artist: one player (the witness) picks a word and draws it; everyone else races to guess.
 * Faster guesses score more, and the witness scores for every correct guess. Letter hints appear
 * as time runs out. Pure TypeScript: no DOM, no network.
 *
 * Strokes travel as compact strings: points on a 0..1023 grid, each coordinate two base-32 characters.
 */
import { skWordList } from './words';

export type SkPhase = 'choose' | 'draw' | 'reveal' | 'gameOver';
/** Special modes. fade: lines fade a few seconds after they are drawn (the reveal shows the whole picture).
 *  relay: two or three players take turns on the same word, 20 seconds each, and all of them score.
 *  ink: one bar of ink and no eraser, undo or clear; ink left when the word is first guessed is a bonus. */
export type SkMode = 'classic' | 'fade' | 'relay' | 'ink';
export const SK_MODES: SkMode[] = ['classic', 'fade', 'relay', 'ink'];
export const SK_FADE_MS = 4000;
export const SK_RELAY_MS = 20_000;
export const SK_INK = 16_000;
/** how much ink a line costs: its length on the 1024 grid, more for a thick brush */
export const inkFactor = (w: number) => 0.5 + w / 28;
export function inkCost(pts: [number, number][], w: number) {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return (d + (pts.length ? 4 : 0)) * inkFactor(w);
}

export interface SkSettings {
  /** times round the table (everyone draws once per lap) */
  laps: number;
  /** seconds to draw */
  seconds: number;
  lang: 'id' | 'en';
  /** show letter hints as time runs out */
  hints: boolean;
  mode?: SkMode;
}

export interface SkLobbyPlayer {
  id: string;
  name: string;
  avatar: number;
  photo?: string;
  frame?: string;
  isHost?: boolean;
  connected?: boolean;
}

export interface SkStroke {
  /** colour index into SK_COLORS (or the eraser) */
  c: number;
  /** brush width on the 1024 grid */
  w: number;
  /** encoded points */
  p: string;
  /** strokes drawn in one go share a group, so undo removes the whole line */
  g: number;
  /** server time it arrived (Fading ink) and the turn it was drawn in (Relay) */
  at?: number;
  k?: number;
}

export interface SkFeed {
  id: string;
  from: string;
  text: string;
  kind: 'guess' | 'correct' | 'close' | 'system';
  at: number;
}

export interface SkState {
  id: string;
  players: SkLobbyPlayer[];
  settings: SkSettings;
  order: string[];
  round: number;
  totalRounds: number;
  phase: SkPhase;
  phaseEndsAt: number | null;
  drawStartedAt: number;
  choices: string[];
  word: string;
  strokes: SkStroke[];
  points: number;
  /** who has guessed this round, and when */
  guessed: Record<string, number>;
  roundPoints: Record<string, number>;
  feed: SkFeed[];
  scores: Record<string, number>;
  used: string[];
  /** letters revealed so far (so the room knows to send an update when another appears) */
  hint: number;
  /** Relay: who draws this word, in turn order, and whose turn it is (index, counting up) */
  artists: string[];
  turn: number;
  /** Limited ink: ink used on this word */
  ink: number;
}

export const SK_MIN_PLAYERS = 2;
export const SK_MAX_PLAYERS = 12;
export const SK_COLORS = ['#1c1816', '#ffffff', '#d0342c', '#ff8a3c', '#f2c40f', '#3fae5a', '#2f7fd0', '#8a4dff', '#ff6fb1', '#8a5a2b', '#7d8794'];
export const SK_ERASER = 99;
export const SK_MAX_POINTS = 9000;
const CHOOSE_MS = 15_000;
const REVEAL_MS = 6_000;

const rid = (n = 8) => Math.random().toString(36).slice(2, 2 + n);

export function defaultSkSettings(lang: 'id' | 'en' = 'id'): SkSettings {
  return { laps: 2, seconds: 80, lang, hints: true, mode: 'classic' };
}

export function sanitizeSkSettings(base: SkSettings, patch: Partial<SkSettings>): SkSettings {
  const s = { ...base };
  if (patch.laps !== undefined) s.laps = Math.max(1, Math.min(3, Math.round(Number(patch.laps) || 1)));
  if (patch.seconds !== undefined) s.seconds = [45, 60, 80, 100, 120].includes(Number(patch.seconds)) ? Number(patch.seconds) : 80;
  if (patch.lang === 'id' || patch.lang === 'en') s.lang = patch.lang;
  if (patch.hints !== undefined) s.hints = !!patch.hints;
  if (patch.mode !== undefined) s.mode = SK_MODES.includes(patch.mode) ? patch.mode : 'classic';
  if (!s.mode) s.mode = 'classic';
  return s;
}

export function validateSk(n: number): string | null {
  if (n < SK_MIN_PLAYERS) return `Sketch Artist needs at least ${SK_MIN_PLAYERS} players.`;
  if (n > SK_MAX_PLAYERS) return `Sketch Artist allows at most ${SK_MAX_PLAYERS} players.`;
  return null;
}

// ------------------------------------------------------------------ points codec
const B32 = '0123456789abcdefghijklmnopqrstuv';
export function encodePoints(pts: [number, number][]): string {
  let out = '';
  for (const [x, y] of pts) {
    const X = Math.max(0, Math.min(1023, Math.round(x)));
    const Y = Math.max(0, Math.min(1023, Math.round(y)));
    out += B32[X >> 5] + B32[X & 31] + B32[Y >> 5] + B32[Y & 31];
  }
  return out;
}
export function decodePoints(p: string): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i + 3 < p.length; i += 4) {
    const v = (k: number) => B32.indexOf(p[i + k]);
    out.push([(v(0) << 5) | v(1), (v(2) << 5) | v(3)]);
  }
  return out;
}

// ------------------------------------------------------------------ words
export const normalizeGuess = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Levenshtein distance, early-out when it gets big. */
function distance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

function pickChoices(s: SkState): string[] {
  const all = skWordList(s.settings.lang).filter((w) => !s.used.includes(w));
  const pool = all.length >= 3 ? all : skWordList(s.settings.lang);
  const out: string[] = [];
  while (out.length < 3) {
    const w = pool[Math.floor(Math.random() * pool.length)];
    if (!out.includes(w)) out.push(w);
  }
  return out;
}

export const drawerOf = (s: SkState, round = s.round) => s.order[round % s.order.length];
export const modeOf = (s: { settings: SkSettings }): SkMode => s.settings.mode ?? 'classic';
/** everyone who draws this word (one, except in Relay) */
export const artistsOf = (s: SkState) => (s.artists?.length ? s.artists : [drawerOf(s)]);
/** whose pencil it is right now */
export const artistNow = (s: SkState) => { const a = artistsOf(s); return a[(s.turn ?? 0) % a.length]; };

// ------------------------------------------------------------------ flow
export function createSkGame(lobby: SkLobbyPlayer[], settings: SkSettings, now: number, id = rid(10)): SkState {
  const players = lobby.map((p) => ({ ...p, connected: p.connected !== false }));
  const s: SkState = {
    id, players, settings, order: players.map((p) => p.id), round: 0, totalRounds: Math.max(1, settings.laps) * players.length,
    phase: 'choose', phaseEndsAt: null, drawStartedAt: 0, choices: [], word: '', strokes: [], points: 0, guessed: {}, roundPoints: {}, feed: [],
    scores: Object.fromEntries(players.map((p) => [p.id, 0])), used: [], hint: 0, artists: [], turn: 0, ink: 0,
  };
  startRound(s, now);
  return s;
}

function startRound(s: SkState, now: number) {
  // skip players who have left
  let guard = 0;
  while (s.players.find((p) => p.id === drawerOf(s))?.connected === false && guard++ < s.order.length && s.round + 1 < s.totalRounds) s.round++;
  s.phase = 'choose';
  s.choices = pickChoices(s);
  s.word = '';
  s.strokes = [];
  s.points = 0;
  s.guessed = {};
  s.roundPoints = {};
  s.hint = 0;
  s.artists = [];
  s.turn = 0;
  s.ink = 0;
  s.phaseEndsAt = now + CHOOSE_MS;
}

export function skChoose(s: SkState, by: string, index: number, now: number): string | null {
  if (s.phase !== 'choose') return 'Not the time to choose.';
  if (by !== drawerOf(s)) return 'The witness chooses the word.';
  const w = s.choices[Math.max(0, Math.min(2, Math.round(Number(index) || 0)))];
  s.word = w;
  s.used.push(w);
  s.phase = 'draw';
  s.drawStartedAt = now;
  s.phaseEndsAt = now + s.settings.seconds * 1000;
  s.turn = 0;
  s.ink = 0;
  if (modeOf(s) === 'relay') {
    // the lead and the next players round the table, two or three in all, always leaving someone to guess
    const live = s.order.filter((id) => s.players.find((p) => p.id === id)?.connected !== false);
    const n = Math.max(1, Math.min(3, live.length - 1));
    const at = s.order.indexOf(by);
    const next = [...s.order.slice(at + 1), ...s.order.slice(0, at)].filter((id) => live.includes(id));
    s.artists = [by, ...next].slice(0, n);
  } else s.artists = [by];
  s.feed.push({ id: rid(6), from: by, text: '', kind: 'system', at: now });
  return null;
}

export function skStroke(s: SkState, by: string, stroke: SkStroke, now = Date.now()): string | null {
  if (s.phase !== 'draw') return 'Not drawing now.';
  const mode = modeOf(s);
  if (mode === 'relay') syncTurn(s, now);
  if (by !== artistNow(s)) return artistsOf(s).includes(by) ? 'Wait for your turn.' : 'Only the witness draws.';
  let p = String(stroke?.p ?? '').replace(/[^0-9a-v]/g, '');
  let n = Math.floor(p.length / 4);
  if (!n) return null;
  const c0 = Number(stroke.c);
  const c = c0 === SK_ERASER ? SK_ERASER : Math.max(0, Math.min(SK_COLORS.length - 1, Math.round(c0) || 0));
  const w = Math.max(2, Math.min(80, Math.round(Number(stroke.w) || 8)));
  if (mode !== 'classic' && c === SK_ERASER && mode !== 'relay') return 'No eraser in this mode.';
  if (mode === 'ink') {
    const left = SK_INK - s.ink;
    if (left <= 0) return 'Out of ink.';
    // the line runs until the ink does
    const pts = decodePoints(p.slice(0, n * 4));
    let k = pts.length;
    while (k > 1 && inkCost(pts.slice(0, k), w) > left) k--;
    if (k === 1 && inkCost(pts.slice(0, 1), w) > left) return 'Out of ink.';
    const used = inkCost(pts.slice(0, k), w);
    s.ink = k < pts.length ? SK_INK : s.ink + used;
    p = encodePoints(pts.slice(0, k));
    n = k;
  }
  if (mode === 'fade') {
    // faded lines make room when the page fills up
    while (s.points + n > SK_MAX_POINTS && s.strokes.length && (s.strokes[0].at ?? 0) < now - SK_FADE_MS) { s.points -= s.strokes[0].p.length / 4; s.strokes.shift(); }
  }
  if (s.points + n > SK_MAX_POINTS) return 'The page is full.';
  s.strokes.push({ c, w, p: p.slice(0, n * 4), g: Math.round(Number(stroke.g) || 0), ...(mode === 'fade' ? { at: now } : {}), ...(mode === 'relay' ? { k: s.turn } : {}) });
  s.points += n;
  return null;
}

/** Relay: whose turn it is follows the clock; true when it moved on */
function syncTurn(s: SkState, now: number) {
  const t = Math.max(0, Math.floor((now - s.drawStartedAt) / SK_RELAY_MS));
  if (t === s.turn) return false;
  s.turn = t;
  return true;
}

export function skUndo(s: SkState, by: string): string | null {
  if (s.phase !== 'draw' || by !== artistNow(s)) return 'Only the witness can undo.';
  if (modeOf(s) === 'ink') return 'No undo with limited ink.';
  const last = s.strokes[s.strokes.length - 1];
  if (!last) return null;
  if (modeOf(s) === 'relay' && last.k !== s.turn) return null;
  s.points -= s.strokes.filter((x) => x.g === last.g).reduce((a, x) => a + x.p.length / 4, 0);
  s.strokes = s.strokes.filter((x) => x.g !== last.g);
  return null;
}

export function skClear(s: SkState, by: string): string | null {
  if (s.phase !== 'draw' || by !== artistNow(s)) return 'Only the witness can clear.';
  if (modeOf(s) !== 'classic') return 'No clearing in this mode.';
  s.strokes = [];
  s.points = 0;
  return null;
}

const guessers = (s: SkState) => s.players.filter((p) => !artistsOf(s).includes(p.id) && p.connected !== false);

export function skGuess(s: SkState, by: string, text: string, now: number): string | null {
  const clean = String(text ?? '').trim().slice(0, 60);
  if (!clean) return null;
  if (s.phase !== 'draw') {
    s.feed.push({ id: rid(6), from: by, text: clean, kind: 'guess', at: now });
    trimFeed(s);
    return null;
  }
  if (artistsOf(s).includes(by)) return 'The witness cannot guess.';
  if (s.guessed[by]) return 'You already got it.';
  const g = normalizeGuess(clean);
  const w = normalizeGuess(s.word);
  if (g === w) {
    s.guessed[by] = now;
    const total = s.settings.seconds * 1000;
    const left = Math.max(0, (s.phaseEndsAt ?? now) - now);
    const order = Object.keys(s.guessed).length; // 1 = first
    const pts = Math.max(10, Math.round(10 + 40 * (left / total))) + (order === 1 ? 5 : 0);
    s.roundPoints[by] = pts;
    s.scores[by] = (s.scores[by] ?? 0) + pts;
    // every artist scores for every right guess; with Limited ink, the ink left pays a bonus on the first one
    for (const d of artistsOf(s)) {
      const bonus = modeOf(s) === 'ink' && order === 1 && d === drawerOf(s) ? Math.round(30 * Math.max(0, SK_INK - s.ink) / SK_INK) : 0;
      s.roundPoints[d] = (s.roundPoints[d] ?? 0) + 10 + bonus;
      s.scores[d] = (s.scores[d] ?? 0) + 10 + bonus;
    }
    s.feed.push({ id: rid(6), from: by, text: '', kind: 'correct', at: now });
    if (guessers(s).every((p) => s.guessed[p.id])) endRound(s, now);
  } else {
    const close = w.length > 3 && distance(g, w) === 1;
    s.feed.push({ id: rid(6), from: by, text: clean, kind: close ? 'close' : 'guess', at: now });
  }
  trimFeed(s);
  return null;
}

function trimFeed(s: SkState) {
  if (s.feed.length > 80) s.feed = s.feed.slice(-80);
}

function endRound(s: SkState, now: number) {
  s.phase = 'reveal';
  s.phaseEndsAt = now + REVEAL_MS;
}

export function skNext(s: SkState, now: number) {
  if (s.round + 1 >= s.totalRounds) {
    s.phase = 'gameOver';
    s.phaseEndsAt = null;
    return;
  }
  s.round += 1;
  startRound(s, now);
}

export function skTick(s: SkState, now: number): boolean {
  if (s.phase === 'draw' && modeOf(s) === 'relay' && (!s.phaseEndsAt || now < s.phaseEndsAt) && syncTurn(s, now)) return true;
  if (s.phase === 'draw') {
    const h = hintCount(s, now);
    if (h !== s.hint && (!s.phaseEndsAt || now < s.phaseEndsAt)) { s.hint = h; return true; }
  }
  if (!s.phaseEndsAt || now < s.phaseEndsAt) return false;
  if (s.phase === 'choose') { skChoose(s, drawerOf(s), Math.floor(Math.random() * 3), now); return true; }
  if (s.phase === 'draw') { endRound(s, now); return true; }
  if (s.phase === 'reveal') { skNext(s, now); return true; }
  return false;
}

export function skRemovePlayer(s: SkState, id: string, now: number) {
  const p = s.players.find((x) => x.id === id);
  if (p) p.connected = false;
  if (s.phase === 'gameOver') return;
  if (s.phase === 'draw' && drawerOf(s) !== id && s.artists?.includes(id)) s.artists = s.artists.filter((x) => x !== id);
  if (drawerOf(s) === id && (s.phase === 'choose' || s.phase === 'draw')) endRound(s, now);
  else if (s.phase === 'draw' && guessers(s).length && guessers(s).every((x) => s.guessed[x.id])) endRound(s, now);
}

// ------------------------------------------------------------------ views
/** "_ _ a _" with some letters revealed as time runs out (spaces and dashes always shown). */
export function wordMask(word: string, revealed: number): string {
  const idx = [...word].map((ch, i) => (/[a-z0-9]/i.test(ch) ? i : -1)).filter((i) => i >= 0);
  // a fixed, word-dependent order so everyone sees the same letters
  let h = 7;
  for (const ch of word) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const shuffled = idx.map((i) => [((h = (Math.imul(h, 1103515245) + 12345) >>> 0)), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const show = new Set(shuffled.slice(0, revealed));
  return [...word].map((ch, i) => (/[a-z0-9]/i.test(ch) ? (show.has(i) ? ch : '_') : ch)).join('');
}

export function hintCount(s: SkState, now: number): number {
  if (!s.settings.hints || s.phase !== 'draw' || !s.phaseEndsAt) return 0;
  const letters = [...s.word].filter((c) => /[a-z0-9]/i.test(c)).length;
  const frac = 1 - (s.phaseEndsAt - now) / (s.settings.seconds * 1000);
  const max = Math.max(0, Math.floor(letters / 2) - (letters <= 4 ? 1 : 0));
  return Math.min(max, frac > 0.75 ? 2 : frac > 0.5 ? 1 : 0);
}

export interface SkView {
  id: string;
  players: SkLobbyPlayer[];
  settings: SkSettings;
  order: string[];
  round: number;
  totalRounds: number;
  phase: SkPhase;
  phaseEndsAt: number | null;
  drawer: string;
  mode: SkMode;
  /** Relay: the artists for this word, whose turn it is and when it passes on */
  artists: string[];
  artist: string;
  turnEndsAt: number | null;
  /** Limited ink: the share of ink left, 0..1 */
  ink: number;
  /** only for the witness while choosing */
  choices: string[];
  /** the word for the witness, for whoever has guessed it, and for everyone at the reveal */
  word: string | null;
  mask: string;
  strokes: SkStroke[];
  guessed: Record<string, number>;
  roundPoints: Record<string, number>;
  feed: SkFeed[];
  scores: Record<string, number>;
  me: string;
}

export function buildSkView(s: SkState, forId: string): SkView {
  const d = drawerOf(s);
  const knows = forId === d || (s.phase === 'draw' && artistsOf(s).includes(forId)) || !!s.guessed[forId] || s.phase === 'reveal' || s.phase === 'gameOver';
  const mode = modeOf(s);
  const turnEnd = mode === 'relay' && s.phase === 'draw' ? Math.min(s.phaseEndsAt ?? Infinity, s.drawStartedAt + ((s.turn ?? 0) + 1) * SK_RELAY_MS) : null;
  return {
    id: s.id, players: s.players, settings: s.settings, order: s.order, round: s.round, totalRounds: s.totalRounds, phase: s.phase, phaseEndsAt: s.phaseEndsAt,
    drawer: d,
    mode, artists: s.phase === 'draw' || s.phase === 'reveal' ? artistsOf(s) : [d], artist: s.phase === 'draw' ? artistNow(s) : d,
    turnEndsAt: turnEnd === Infinity ? null : turnEnd, ink: mode === 'ink' ? Math.max(0, 1 - (s.ink ?? 0) / SK_INK) : 1,
    choices: forId === d && s.phase === 'choose' ? s.choices : [],
    word: knows ? s.word || null : null,
    mask: s.word ? wordMask(s.word, s.phase === "draw" ? s.hint : 0) : "",
    strokes: s.strokes,
    guessed: s.guessed,
    roundPoints: s.roundPoints,
    // a "close" guess is only shown to the one who made it
    feed: s.feed.filter((f) => f.kind !== 'close' || f.from === forId).slice(-40),
    scores: s.scores,
    me: forId,
  };
}
